import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Permission from "@config/db/models/Permission";
import Role from "@config/db/models/Role";
import RolePermission from "@config/db/models/RolePermission";
import { PostgresManager } from "@config/db/PostgresManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IPermission } from "@modules/auth-service/authorization/authorize/io/IPermission";
import { IRole, IRoleRequest } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { RoleService } from "@modules/auth-service/role-management/services/roles/RoleService";
import { RoleDataValidator } from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Transaction } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";

/**
 * Service class for managing roles.
 */
export class RoleServiceImpl implements RoleService
{
    /**
     * Singleton instance of RoleService.
     */
    private static instance: RoleService;

    /**
     * The partner access control service instance.
     */
    private readonly partnerAccessControlService: PartnerAccessControlService;

    /**
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param partnerAccessControlService - The partner access control service instance.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, partnerAccessControlService: PartnerAccessControlService, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RoleServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of RoleService.
     *
     * @returns The singleton instance of RoleService.
     */
    public static getInstance(): RoleService
    {
        if (!RoleServiceImpl.instance)
        {
            RoleServiceImpl.instance = new RoleServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return RoleServiceImpl.instance;
    }

    /**
     * Creates a new role.
     *
     * @param body - The request body containing role data.
     * @param _options - The options to use when creating the role.
     * @param service_data - The service data containing user information.
     * @returns The created role.
     * @throws ValidationError if validation fails.
     * @throws ServerError if role creation fails.
     */
    public async create(body: Partial<IRoleRequest>, _options: FindOptions = {}, service_data?: IServiceData): Promise<IRole>
    {
        const { name, description, label, partner_id = service_data?.verified_user?.partner_id, permissions } = body;

        const existingRole: number = await Role.count({ where: { name } });

        if (existingRole > 0)
        {
            throw new ValidationError(ValidationError.DUPLICATE_ENTRY, `Role with name '${name}' already exists.`, ["name"], {
                resource: ResourceTypes.ROLE,
                conflicts: [name]
            });
        }

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let role: Role;

        try
        {
            role = await Role.create({ name, description, label, partner_id }, { transaction });

            const rolePermissions = permissions.map((perm: IPermission) => ({
                role_id: role.role_id,
                permission_id: perm.permission_id
            }));

            await RolePermission.bulkCreate(rolePermissions, { transaction });

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create role: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ROLE);

        try
        {
            const createdRole: Role = await Role.findByPk(role.role_id, {
                include: [Permission]
            });

            return <IRole> this.validateOutput(createdRole.toJSON<IRole>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Create role: Failed to get role: ${error.message}`);
        }
    };

    /**
     * Deletes a role by ID.
     *
     * @param body - The request body containing role ID.
     * @param service_data - The service data.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if role deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;
        let role: Role;

        try
        {
            role = await Role.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete role with error:  ${error.message}`);
        }

        if (!role)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Role with ID ${id} not found.`);
        }

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IRole>>(role, service_data.verified_user);

        try
        {
            await role.destroy();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete user images with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ROLE, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        return { id };
    };

    /**
     * Updates a role.
     *
     * @param body - The request body containing role data.
     * @param options - The options to use when updating the role.
     * @param service_data - The service data.
     * @returns The updated role.
     * @throws ValidationError if validation fails.
     * @throws ServerError if role update fails.
     */
    public async update(body: Partial<IRoleRequest>, options: FindOptions = {}, service_data: IServiceData): Promise<IRole>
    {
        const { id, ...updatedValues } = body;
        const { name, description, label, permissions: incomingPermissions } = updatedValues;

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IRole>>(body, service_data.verified_user);

        let roleToUpdate: Role;

        try
        {
            roleToUpdate = await Role.findByPk(id, { include: [Permission] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update role with error:  ${error.message}`);
        }

        if (!roleToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Role with ID ${id} not found.`);
        }

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            await roleToUpdate.update({ name, description, label }, { transaction });

            if (incomingPermissions && incomingPermissions.length)
            {
                const incomingPermissionIds: string[] = incomingPermissions.map((perm: IPermission): string => perm.permission_id);
                const existingPermissionIds: string[] = roleToUpdate.toJSON<IRole>().permissions.map((perm: Permission): string => perm.permission_id);
                const permissionsToRemove: string[] = existingPermissionIds.filter(
                    (permId: string): boolean => !incomingPermissionIds.includes(permId)
                );
                const permissionsToAdd: IPermission[] = incomingPermissions.filter(
                    (perm: IPermission): boolean => !existingPermissionIds.includes(perm.permission_id)
                );

                if (permissionsToRemove.length > 0)
                {
                    await RolePermission.destroy({
                        where: {
                            role_id: id,
                            permission_id: permissionsToRemove
                        },
                        transaction
                    });
                }

                if (permissionsToAdd.length > 0)
                {
                    const newRolePermissions = permissionsToAdd.map((perm: IPermission) => ({
                        role_id: id,
                        permission_id: perm.permission_id
                    }));

                    await RolePermission.bulkCreate(newRolePermissions, { transaction });
                }
            }

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to update role: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ROLE, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        try
        {
            const updatedRole: Role = await Role.findByPk(id, {
                include: [Permission]
            });

            return <IRole> this.validateOutput(updatedRole.toJSON<IRole>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Update role: Failed to get role: ${error.message}`);
        }
    }

    /**
     * Gets a role by ID.
     *
     * @param body - The request body containing role ID.
     * @param options - The options to use when finding the role.
     * @param service_data - The service data.
     * @returns The role with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if role retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<IRole>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.ROLE}:${id}`;

        const cachedRole: IRole = await this.cacheUtils.get<IRole>(cacheKey);

        if (cachedRole)
        {
            return cachedRole;
        }

        let role: Role;

        try
        {
            role = await Role.findByPk(id, { ...options, include: [Permission] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get role by id with error:  ${error.message}`);
        }

        if (!role)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Role with ID ${id} not found.`);
        }

        const plainRole: IRole = role.toJSON<IRole>();

        this.partnerAccessControlService.enforcePartnerAccess<IRole>(plainRole, service_data.verified_user);

        const validatedOutput = <IRole> this.validateOutput(plainRole, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetch all roles.
     *
     * @param params - The request parameters.
     * @param options - The options to use when finding the roles.
     * @param service_data - The service data.
     * @returns All roles.
     * @throws ValidationError if validation fails.
     * @throws ServerError if role retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IRole>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "role_id",
            searchFields: ["name"]
        });

        let roles: IPaginatedResult<IRole>;

        try
        {
            roles = await PaginationUtils.paginate<Role, IRole>(Role, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<IRole>(service_data.verified_user, filters), ...options,
                include: [Permission]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all roles with error:  ${error.message}`);
        }

        return <IPaginatedResult<IRole>> this.validateOutput(roles, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param role - The role to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(role: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IRole | IRole[] | IPaginatedResult<IRole>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: RoleDataValidator.outputValidate,
            [ValidationTypes.ALL]: RoleDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: RoleDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: RoleDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](role);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
