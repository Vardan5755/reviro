import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Group from "@config/db/models/Group";
import GroupRole from "@config/db/models/GroupRole";
import Permission from "@config/db/models/Permission";
import Role from "@config/db/models/Role";
import { PostgresManager } from "@config/db/PostgresManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IGroup, IGroupRequest } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { GroupService } from "@modules/auth-service/role-management/services/groups/GroupService";
import { GroupDataValidator } from "@modules/auth-service/role-management/services/groups/validator/GroupDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Transaction } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import UserGroup from "@config/db/models/UserGroup";
import UserRole from "@config/db/models/UserRole";
import CustomerGroup from "@config/db/models/CustomerGroup";
import CustomerRole from "@config/db/models/CustomerRole";
import ReviewerGroup from "@config/db/models/ReviewerGroup";
import ReviewerRole from "@config/db/models/ReviewerRole";

/**
 * Service class for managing groups.
 */
export class GroupServiceImpl implements GroupService
{
    /**
     * Singleton instance of GroupService.
     */
    private static instance: GroupService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GroupServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of GroupService.
     *
     * @returns The singleton instance of GroupService.
     */
    public static getInstance(): GroupService
    {
        if (!GroupServiceImpl.instance)
        {
            GroupServiceImpl.instance = new GroupServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return GroupServiceImpl.instance;
    }

    /**
     * Creates a new group.
     *
     * @param body - The request body containing group data.
     * @param _options - The options to use when creating the group.
     * @param service_data - The service data containing the verified user.
     * @returns The created group.
     * @throws ValidationError if validation fails.
     * @throws ServerError if group creation fails.
     */
    public async create(body: Partial<IGroupRequest>, _options: FindOptions = {}, service_data: IServiceData): Promise<IGroup>
    {
        const { name, description, label, partner_id = service_data?.verified_user?.partner_id, roles } = body;

        const existingGroup: number = await Group.count({ where: { name } });

        if (existingGroup > 0)
        {
            throw new ValidationError(ValidationError.DUPLICATE_ENTRY, `Group with name '${name}' already exists.`, ["name"], {
                resource: ResourceTypes.GROUP,
                conflicts: [name]
            });
        }

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let group: Group;

        try
        {
            group = await Group.create({ name, description, label, partner_id }, { transaction });

            const groupRole = roles.map((role: IRole) => ({
                group_id: group.group_id,
                role_id: role.role_id
            }));

            await GroupRole.bulkCreate(groupRole, { transaction });

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create group: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.GROUP);

        try
        {
            const createdGroup: Group = await Group.findByPk(group.group_id, {
                include: { model: Role, include: [Permission] }
            });

            return <IGroup> this.validateOutput(createdGroup.toJSON<IGroup>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Create group: Failed to get group: ${error.message}`);
        }
    };

    /**
     * Deletes a group by ID.
     *
     * @param body - The request body containing group ID.
     * @param service_data - The service data containing the verified user.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if group deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;
        let group: Group;

        try
        {
            group = await Group.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete group with error:  ${error.message}`);
        }

        if (!group)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Group with ID ${id} not found.`);
        }

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IGroup>>(group, service_data.verified_user);

        try
        {
            await group.destroy();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete user images with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.GROUP, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        return { id };
    };

    /**
     * Updates a group.
     *
     * @param body - The request body containing group data.
     * @param _options - The options to use when updating the group.
     * @param service_data - The service data containing the verified user.
     * @returns The updated group.
     * @throws ValidationError if validation fails.
     * @throws ServerError if group update fails.
     */
    public async update(body: Partial<IGroupRequest>, _options: FindOptions = {}, service_data: IServiceData): Promise<IGroup>
    {
        const { id, ...updatedValues } = body;
        const { name, description, label, roles: incomingRoles } = updatedValues;

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IGroup>>(body, service_data.verified_user);

        let groupToUpdate: Group;

        try
        {
            groupToUpdate = await Group.findByPk(id, { include: [Role] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update group with error:  ${error.message}`);
        }

        if (!groupToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Group with ID ${id} not found.`);
        }

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            await groupToUpdate.update({ name, description, label }, { transaction });

            if (incomingRoles && incomingRoles.length)
            {
                const incomingRoleIds: string[] = incomingRoles.map((role: IRole): string => role.role_id);
                const existingRoleIds: string[] = groupToUpdate.toJSON<IGroup>().roles.map((role: IRole): string => role.role_id);
                const rolesToRemove: string[] = existingRoleIds.filter(
                    (roleId: string): boolean => !incomingRoleIds.includes(roleId)
                );
                const rolesToAdd: IRole[] = incomingRoles.filter(
                    (role: IRole): boolean => !existingRoleIds.includes(role.role_id)
                );

                if (rolesToRemove.length > 0)
                {
                    await this.removeRoleFromGroup(id, rolesToRemove, transaction);
                }

                if (rolesToAdd.length > 0)
                {
                    const newGroupRole = rolesToAdd.map((role: IRole) => ({
                        group_id: id,
                        role_id: role.role_id
                    }));
                    await GroupRole.bulkCreate(newGroupRole, { transaction });
                }
            }

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to update group: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.GROUP, CacheKeys.ACTOR, CacheKeys.USER, CacheKeys.CUSTOMER, CacheKeys.REVIEWER);

        try
        {
            const updatedGroup: Group = await Group.findByPk(id, {
                include: { model: Role, include: [Permission] }
            });

            return <IGroup> this.validateOutput(updatedGroup.toJSON<IGroup>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Update group: Failed to get group: ${error.message}`);
        }
    }

    /**
     * Gets a group by ID.
     *
     * @param body - The request body containing group ID.
     * @param options - The options to use when finding the group.
     * @param service_data - The service data containing the verified user.
     * @returns The group with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if group retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<IGroup>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.GROUP}:${id}`;

        const cachedGroup: IGroup = await this.cacheUtils.get<IGroup>(cacheKey);

        if (cachedGroup)
        {
            return cachedGroup;
        }

        let group: Group;

        try
        {
            group = await Group.findByPk(id, { ...options, include: { model: Role, include: [Permission] } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get group by id with error:  ${error.message}`);
        }

        if (!group)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Group with ID ${id} not found.`);
        }

        const plainGroup: IGroup = group.toJSON<IGroup>();

        this.partnerAccessControlService.enforcePartnerAccess<IGroup>(plainGroup, service_data.verified_user);

        const validatedOutput = <IGroup> this.validateOutput(plainGroup, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetch all groups.
     *
     * @param params - The request parameters.
     * @param options - The options to use when finding the groups.
     * @param service_data - The service data containing the verified user.
     * @returns All groups.
     * @throws ValidationError if validation fails.
     * @throws ServerError if group retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IGroup>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "group_id",
            searchFields: ["name"]
        });

        let groups: IPaginatedResult<IGroup>;

        try
        {
            groups = await PaginationUtils.paginate<Group, IGroup>(Group, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<IGroup>(service_data.verified_user, filters), ...options,
                include: { model: Role, include: [Permission] }
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all groups with error:  ${error.message}`);
        }

        return <IPaginatedResult<IGroup>> this.validateOutput(groups, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param group - The group to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(group: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IGroup | IGroup[] | IPaginatedResult<IGroup>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: GroupDataValidator.outputValidate,
            [ValidationTypes.ALL]: GroupDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: GroupDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: GroupDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](group);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };

    private async removeRoleFromGroup(groupId: string, rolesToRemove: string[], transaction: Transaction): Promise<void>
    {
        await GroupRole.destroy({
            where: {
                group_id: groupId,
                role_id: rolesToRemove
            },
            transaction
        });

        const userGroupEntries: UserGroup[] = await UserGroup.findAll({
            where: { group_id: groupId },
            transaction
        });

        const userIds: string[] = userGroupEntries.map((userGroup: UserGroup): string => userGroup.user_id);

        if (userIds)
        {
            await UserRole.destroy({
                where: {
                    user_id: userIds,
                    role_id: rolesToRemove
                },
                transaction
            });
        }

        const customerGroups: CustomerGroup[] = await CustomerGroup.findAll({
            where: { group_id: groupId },
            transaction
        });

        const customerIds: string[] = customerGroups.map((customerGroup: CustomerGroup): string => customerGroup.customer_id);

        if (customerIds)
        {
            await CustomerRole.destroy({
                where: {
                    customer_id: customerIds,
                    role_id: rolesToRemove
                },
                transaction
            });
        }

        const reviewerGroups: ReviewerGroup[] = await ReviewerGroup.findAll({
            where: { group_id: groupId },
            transaction
        });

        const reviewerIds: string[] = reviewerGroups.map((reviewerGroup: ReviewerGroup): string => reviewerGroup.reviewer_id);

        if (reviewerIds)
        {
            await ReviewerRole.destroy({
                where: {
                    reviewer_id: reviewerIds,
                    role_id: rolesToRemove
                },
                transaction
            });
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
