import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import Permission from "@config/db/models/Permission";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IPermission, IPermissionRequest } from "@modules/auth-service/authorization/authorize/io/IPermission";
import { PermissionService } from "@modules/auth-service/role-management/services/permissions/PermissionService";
import {
    PermissionDataValidator
} from "@modules/auth-service/role-management/services/permissions/validator/PermissionDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, WhereOptions } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { IServiceData, IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { AuthUtils } from "@utils/auth/AuthUtils";

/**
 * Service class for managing permission.
 */
export class PermissionServiceImpl implements PermissionService
{
    /**
     * The singleton instance of `PermissionService`.
     *
     * @private
     */
    private static instance: PermissionService;

    /**
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PermissionServiceImpl.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of PermissionService.
     *
     * @returns The singleton instance of PermissionService.
     */
    public static getInstance(): PermissionService
    {
        if (!PermissionServiceImpl.instance)
        {
            PermissionServiceImpl.instance = new PermissionServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return PermissionServiceImpl.instance;
    }

    /**
     * Creates a new permission.
     *
     * @param body - The request body containing permission data.
     * @returns The created permission.
     * @throws ValidationError if validation fails.
     * @throws ServerError if permission creation fails.
     */
    public async create(body: Partial<IPermissionRequest>): Promise<IPermission>
    {
        const { name, description, label, tag } = body;

        const existingPermission: number = await Permission.count({ where: { name } });

        if (existingPermission > 0)
        {
            throw new ValidationError(ValidationError.DUPLICATE_ENTRY, `Permission with name '${name}' already exists.`, ["name"], {
                resource: ResourceTypes.PERMISSION,
                conflicts: [name]
            });
        }

        let permission: Permission;

        try
        {
            permission = await Permission.create({
                name,
                description,
                label,
                tag
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create permission: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PERMISSION);

        return <IPermission> this.validateOutput(permission.toJSON<IPermission>());
    };

    /**
     * Deletes a permission by ID.
     *
     * @param body - The request body containing permission ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if permission deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number;

        try
        {
            deleteCount = await Permission.destroy({ where: { permission_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete permission with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Permission with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PERMISSION, CacheKeys.ROLE, CacheKeys.GROUP, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        return { id, deleteCount };
    };

    /**
     * Updates a permission.
     *
     * @param body - The request body containing permission data.
     * @returns The updated permission.
     * @throws ValidationError if validation fails.
     * @throws ServerError if permission update fails.
     */
    public async update(body: Partial<IPermissionRequest>): Promise<IPermission>
    {
        const { id, ...updatedValues } = body;

        let permissionToUpdate: Permission;

        try
        {
            permissionToUpdate = await Permission.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update permission with error:  ${error.message}`);
        }

        if (!permissionToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Permission with ID ${id} not found.`);
        }

        try
        {
            await permissionToUpdate.update(updatedValues);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update permission: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PERMISSION, CacheKeys.ROLE, CacheKeys.GROUP, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        return <IPermission> this.validateOutput(permissionToUpdate.toJSON<IPermission>());
    }

    /**
     * Gets a permission by ID.
     *
     * @param body - The request body containing permission ID.
     * @param options - The options to use when finding the permission.
     * @returns The permission with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if permission retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<IPermission>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.PERMISSION}:${id}`;

        const cachedPermission: IPermission = await this.cacheUtils.get<IPermission>(cacheKey);

        if (cachedPermission)
        {
            return cachedPermission;
        }

        let permission: Permission;

        try
        {
            permission = await Permission.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get permission by id with error:  ${error.message}`);
        }

        if (!permission)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Permission with ID ${id} not found.`);
        }

        const validatedOutput = <IPermission> this.validateOutput(permission.toJSON<IPermission>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetches all permissions.
     *
     * @returns An array of all permissions.
     * @throws ServerError if permission retrieval fails.
     */
    public async fetchAll(
        params: {},
        options: FindOptions = {},
        service_data?: IServiceData
    ): Promise<IPaginatedResult<IPermission>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "permission_id",
            searchFields: ["name"]
        });

        const verifiedUser: IUserProfile = service_data?.verified_user;

        let whereClause: WhereOptions<IPermission> = { ...filters };

        try
        {
            const isNotInternalAdmin: boolean = verifiedUser ? AuthUtils.isNotInternalAdmin(verifiedUser) : false;

            if (isNotInternalAdmin)
            {
                const effectivePermissions: string[] = verifiedUser.permissions ?? [];

                whereClause = {
                    ...whereClause,
                    name: effectivePermissions.length > 0 ? effectivePermissions : "__none__"
                };
            }

            const permissions: IPaginatedResult<IPermission> = await PaginationUtils.paginate<Permission, IPermission>(Permission, paginationParams, {
                where: whereClause,
                ...options
            });

            return this.validateOutput(
                permissions,
                options && Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL
            ) as IPaginatedResult<IPermission>;
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all permissions with error: ${error.message}`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param permission - The permission to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(permission: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IPermission | IPermission[] | IPaginatedResult<IPermission>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: PermissionDataValidator.outputValidate,
            [ValidationTypes.ALL]: PermissionDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: PermissionDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: PermissionDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](permission);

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
