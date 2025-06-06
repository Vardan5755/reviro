import { Constants } from "@common/io/Constants";
import { AssociationTypes } from "@common/io/enum/AssociationTypes";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Group from "@config/db/models/Group";
import Role from "@config/db/models/Role";
import User from "@config/db/models/User";
import UserGroup from "@config/db/models/UserGroup";
import UserRole from "@config/db/models/UserRole";
import { PostgresManager } from "@config/db/PostgresManager";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IServiceData, IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IUser } from "@modules/user-service/services/io/IUser";
import { UserService } from "@modules/user-service/services/user/UserService";
import { UserDataValidator } from "@modules/user-service/services/user/validator/UserDataValidator";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { IPasswordPayload } from "@utils/password/io/IPasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, ModelStatic, Op, Transaction } from "sequelize";
import { UserUtils } from "@utils/user/UserUtils";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { GroupService } from "@modules/auth-service/role-management/services/groups/GroupService";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { GroupServiceImpl } from "@modules/auth-service/role-management/services/groups/impl/GroupServiceImpl";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { ActorUtils } from "@common/actor/ActorUtils";
import { AuthUtils } from "@utils/auth/AuthUtils";
import { BadRequestError } from "@errors/BadRequestError";
import { FilterUtils } from "@utils/filters/FilterUtils";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing users.
 */
export class UserServiceImpl implements UserService
{
    /**
     * Singleton instance of UserService.
     */
    private static instance: UserService;

    /**
     * The partner access control service instance.
     */
    private readonly partnerAccessControlService: PartnerAccessControlService;

    /**
     * The group service instance.
     */
    private readonly groupService: GroupService;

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
     * @param partnerAccessControlService - The partner access control service instance.
     * @param groupService - The group service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, partnerAccessControlService: PartnerAccessControlService, groupService: GroupService, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService;
        this.groupService = groupService;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of UserService.
     *
     * @returns The singleton instance of UserService.
     */
    public static getInstance(): UserService
    {
        if (!UserServiceImpl.instance)
        {
            UserServiceImpl.instance = new UserServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), GroupServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return UserServiceImpl.instance;
    }

    /**
     * Creates a new user.
     *
     * @param body - The request body containing user data.
     * @param _options - The options for the query.
     * @param service_data - The service data containing the verified user.
     * @returns The created user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user creation fails.
     */
    public async create(body: Partial<IUser>, _options: FindOptions = {}, service_data: IServiceData): Promise<IUser>
    {
        await UserUtils.checkEmailExists<User>(User, body.email, ResourceTypes.USER);

        const verifiedUser: IUserProfile = service_data?.verified_user;

        let user: User;
        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            body.password = (await PasswordUtils.generatePassword(body.password)).hashedPassword;

            if (AuthUtils.isNotInternalAdmin(verifiedUser))
            {
                body.partner_id = verifiedUser.partner_id;
                body.parent_id = verifiedUser.id;
            }

            const validBody: Partial<IUser> = FilterUtils.filterValidObjectValues<IUser>(body, true);

            user = await User.create(validBody, { transaction });

            const promises = [];
            let combinedRoles: IRole[] = body.roles || [];

            if (body.groups && body.groups.length)
            {
                const userGroups = body.groups.map((group: IGroup) => ({
                    user_id: user.user_id,
                    group_id: group.group_id
                }));

                promises.push(UserGroup.bulkCreate(userGroups, { transaction }));

                const groupIds: string[] = body.groups.map((group: IGroup): string => group.group_id);

                const groupsWithRoles: IPaginatedResult<IGroup> = await this.groupService.fetchAll({ limit: groupIds.length }, {
                    where: {
                        group_id: { [Op.in]: groupIds }
                    }
                }, service_data);

                const rolesFromGroups: IRole[] = groupsWithRoles.data.flatMap((group: IGroup): IRole[] => group.roles) || [];

                combinedRoles = combinedRoles.concat(rolesFromGroups);
            }

            const uniqueRoles: IRole[] = Array.from(
                new Map(combinedRoles.map((role: IRole): [string, IRole] => [
                    role.role_id,
                    role
                ])).values()
            );

            if (uniqueRoles.length)
            {
                const userRoles = uniqueRoles.map(role => ({
                    user_id: user.user_id,
                    role_id: role.role_id
                }));
                promises.push(UserRole.bulkCreate(userRoles, { transaction }));
            }

            await Promise.all(promises).catch(error =>
            {
                const errMessage = `Failed to create user associations with error: ${error.message}`;
                logger.error(errMessage);
                throw new ServerError(ServerError.INTERNAL, errMessage);
            });
            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create user with error: ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.USER);

        try
        {
            const actor: IUser = await this.fetchUserWithPermissions(user.user_id);

            return <IUser> this.validateOutput(actor);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Create user: Failed to get user: ${error.message}`);
        }
    }

    /**
     * Deletes a user by ID.
     *
     * @param body - The request body containing user ID.
     * @param service_data - The service data containing the verified user.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;
        let user: User;

        try
        {
            user = await User.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete user with error:  ${error.message}`);
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IUser>>(user, service_data.verified_user);

        try
        {
            await FileUtils.deleteImage(user.image);
            await user.destroy();
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete user images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.USER);

        return { id };
    };

    /**
     * Updates a user.
     *
     * @param body - The request body containing user data.
     * @param options - The options for the query.
     * @param service_data - The service data containing the verified user.
     * @returns The updated user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user update fails.
     */
    public async update(body: Partial<IUser>, options: FindOptions = {}, service_data: IServiceData): Promise<IUser>
    {
        const { id, roles, groups, ...updatedValues } = body;

        const userProfile: IUserProfile = service_data?.verified_user;

        if (userProfile)
        {
            this.partnerAccessControlService.enforcePartnerAccess<Partial<IUser>>(body, userProfile);
        }

        let userToUpdate: User;

        try
        {
            userToUpdate = await User.findByPk(id, {
                ...options,
                include: [
                    Role,
                    Group
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update user with error: ${error.message}`);
        }

        if (!userToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        if (userToUpdate.partner_id && body.partner_id && (body.partner_id !== userToUpdate.partner_id))
        {
            throw new BadRequestError(BadRequestError.BAD_ACTION, "Action not allowed: Cannot change partner of a user that already belongs to a partner.");
        }

        if (!AuthUtils.canUpdateUser(userProfile, userToUpdate.toJSON<IUser>()))
        {
            throw new BadRequestError(BadRequestError.BAD_ACTION, "Action not allowed: Child user cannot update parent user.");
        }

        if (updatedValues.password)
        {
            try
            {
                const hashedPassword: IPasswordPayload = await PasswordUtils.generatePassword(updatedValues.password);
                updatedValues.password = hashedPassword.hashedPassword;
            }
            catch (error)
            {
                throw new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${error.message}`);
            }
        }

        let transaction: Transaction = null;

        if (!options.transaction)
        {
            transaction = await PostgresManager.getInstance().sequelize.transaction();
            options.transaction = transaction;
        }

        try
        {
            let combinedRoles: IRole[] = roles || [];

            if (groups && groups.length)
            {
                const groupIds: string[] = groups.map((group: IGroup): string => group.group_id);
                const groupsWithRoles: IPaginatedResult<IGroup> = await this.groupService.fetchAll({ limit: groupIds.length }, {
                    where: {
                        group_id: { [Op.in]: groupIds }
                    }
                }, service_data);

                const rolesFromGroups: IRole[] = groupsWithRoles.data.flatMap((group: IGroup): IRole[] => group.roles) || [];

                combinedRoles = combinedRoles.concat(rolesFromGroups);

                await this.updateAssociatedEntities(userToUpdate, AssociationTypes.GROUPS, id, groups, options);
            }

            if (combinedRoles.length)
            {
                const uniqueRoles: IRole[] = Array.from(new Map(combinedRoles.map((role: IRole): [string, IRole] => [
                    role.role_id,
                    role
                ])).values());

                await this.updateAssociatedEntities(userToUpdate, AssociationTypes.ROLES, id, uniqueRoles, options);
            }

            if (Object.keys(updatedValues).includes("image"))
            {
                await FileUtils.deleteImage(userToUpdate.image);
            }

            await userToUpdate.update(updatedValues, {
                returning: true,
                transaction: options.transaction
            });

            if (transaction)
            {
                await transaction.commit();
            }
        }
        catch (error)
        {
            if (transaction)
            {
                await transaction.rollback();
            }

            throw new ServerError(ServerError.INTERNAL, `Update Associations: Failed to update user with error: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ACTOR, CacheKeys.USER);

        try
        {
            const user: IUser = await this.fetchUserWithPermissions(id);

            return <IUser> this.validateOutput(user);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Update role: Failed to get role: ${error.message}`);
        }
    }

    /**
     * Gets a user by ID.
     *
     * @param body - The request body containing user ID.
     * @param options - The options to use when finding the user.
     * @param service_data - The service data containing the verified user.
     * @returns The user with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data?: IServiceData): Promise<IUser>
    {
        const { id } = body;
        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.USER);

        const cachedUser: IUser = await this.cacheUtils.get<IUser>(cacheKey);

        if (cachedUser)
        {
            return cachedUser;
        }

        let user: User;

        try
        {
            let findOptions: FindOptions = {
                include: [
                    { model: Group, include: [{ model: Role }] },
                    { model: Role }
                ]
            };

            if (options && Object.keys(options).length)
            {
                findOptions = options;
            }

            user = await User.findByPk(id, findOptions);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${error.message}`);
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        const plainUser: IUser = user.toJSON<IUser>();

        const userProfile: IUserProfile = service_data?.verified_user;

        if (userProfile)
        {
            this.partnerAccessControlService.enforcePartnerAccess<IUser>(plainUser, service_data.verified_user);
        }

        const validatedOutput: IUser = <IUser> this.validateOutput(plainUser, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a user by Email.
     *
     * @param body - The request body containing email.
     * @param shouldThrow - Whether to throw an error if the user is not found.
     * @param options - The options to use when finding the user.
     * @returns The user with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true, options: FindOptions = {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateFetchUserByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${validation.value.email}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.USER);

        const cachedUser: IUser = await this.cacheUtils.get<IUser>(cacheKey);

        if (cachedUser)
        {
            return cachedUser;
        }

        let user: User;

        try
        {
            user = await User.findOne({ where: { email: validation.value.email }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find user with email ${validation.value.email}, error: ${error.message}`);
        }

        if (!user)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `User with email ${validation.value.email} not found.`);
            }

            return null;
        }

        const validatedOutput = <IUser> this.validateOutput(user.toJSON<IUser>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a user by google ID.
     *
     * @param body - The request body containing google ID.
     * @param shouldThrow
     * @returns The user with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchByGoogleId(body: {}, shouldThrow: boolean = true): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateFetchUserByGoogleIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(validation.value.google_id, CacheKeys.USER);

        const cachedUser: IUser = await this.cacheUtils.get<IUser>(cacheKey);

        if (cachedUser)
        {
            return cachedUser;
        }

        let user: User;

        try
        {
            user = await User.findOne({ where: { google_id: validation.value.google_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find user with google id ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!user)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `User with google ID ${validation.value.google_id} not found.`);
            }

            return null;
        }

        const validatedOutput = <IUser> this.validateOutput(user.toJSON<IUser>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetches all users.
     *
     * @returns An array of all users.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IUser>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "user_id",
            searchFields: [
                "first_name",
                "last_name"
            ]
        });

        const verifiedUser: IUserProfile = service_data.verified_user;
        let users: IPaginatedResult<IUser>;

        try
        {
            const isPartnerAndIsChild: boolean = AuthUtils.isNotInternalAdmin(verifiedUser) && AuthUtils.isChildAccount(verifiedUser);

            if (isPartnerAndIsChild)
            {
                filters["parent_id"] = { [Op.not]: null };
            }

            users = await PaginationUtils.paginate<User, IUser>(User, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<IUser>(service_data.verified_user, filters, "partner_id", "user_id"),
                ...options,
                attributes: ["user_id"]
            });

            users.data = await Promise.all(
                users.data.map((user: IUser): Promise<IUser> =>
                    this.fetchUserWithPermissions(user.user_id)
                )
            );
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all users with error:  ${error.message}`);
        }

        return <IPaginatedResult<IUser>> this.validateOutput(users, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Resend onboarding email to the user.
     *
     * @param body - The request body containing user ID.
     * @param options - The query options.
     * @throws ServerError if user retrieval fails.
     */
    public async resendOnboardingEmail(body: Partial<IById>, options: FindOptions = {}): Promise<IUser>
    {
        const { id } = body;

        let user: IUser;

        try
        {
            user = await this.fetchById({ id }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, error.message);
        }

        const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.USER_LOGIN }, {
            subject: user.user_id,
            expiresIn: Constants.DEFAULT_JWT_EXPIRATION
        }, user.password);

        const { queues } = RabbitConfig;

        const createUserData = {
            from: process.env.FROM_MAIL,
            to: user.email,
            subject: SendGridTemplates[Actions.ONBOARD_USER].subject,
            data: {
                action: Actions.ONBOARD_USER,
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                access_token: access_token
            }
        };

        logger.info(createUserData, "ResendEmail: user create data");

        await RabbitManager.getInstance().publish(createUserData,
            queues.notificationCommand.exchange,
            queues.notificationCommand.bindingKey
        );

        return user;
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param user - The user to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(user: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IUser | IUser[] | IPaginatedResult<IUser>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: UserDataValidator.outputValidate,
            [ValidationTypes.ALL]: UserDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: UserDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: UserDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](user);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };

    /**
     * Function to update associated entities of a user.
     *
     * @param userToUpdate - The updated company.
     * @param associationType - The name of the table that you want to update.
     * @param userId - The user id.
     * @param associationData - The updated values.
     * @param options - The options for the query.
     * @throws ServerError if update fails.
     */

    private async updateAssociatedEntities(userToUpdate: User, associationType: AssociationTypes, userId: string, associationData: IRole[] | IGroup[], options: FindOptions): Promise<void>
    {
        try
        {
            const isRole: boolean = associationType === "roles";
            const associationModel = isRole ? UserRole : UserGroup;
            const foreignKey = isRole ? "role_id" : "group_id";

            const incomingIds: string[] = associationData.map((item: IRole | IGroup) => item[foreignKey]);
            const existingIds: string[] = userToUpdate.toJSON<IUser>()[associationType].map((item: IRole | IGroup) => item[foreignKey]);

            const idsToRemove: string[] = existingIds.filter((id: string): boolean => !incomingIds.includes(id));
            const idsToAdd = associationData.filter((item: IRole | IGroup): boolean => !existingIds.includes(item[foreignKey]));

            if (idsToRemove.length)
            {
                await (associationModel as ModelStatic<UserRole | UserGroup>).destroy({
                    where: {
                        user_id: userId,
                        [foreignKey]: idsToRemove
                    },
                    transaction: options.transaction
                });
            }

            if (idsToAdd.length)
            {
                const newAssociations = idsToAdd.map((item: IRole | IGroup) => ({
                    user_id: userId,
                    [foreignKey]: item[foreignKey]
                }));
                await (associationModel as ModelStatic<UserRole | UserGroup>).bulkCreate(newAssociations, { transaction: options.transaction });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update user associated entities with error:  ${error.message}`);
        }
    }

    /**
     * Fetches a user with permissions.
     *
     * @param userId - The ID of the user to fetch.
     * @returns The user with permissions.
     * @throws ServerError if fetching the user fails.
     */
    private fetchUserWithPermissions: (userId: string) => Promise<IUser> = async (userId: string): Promise<IUser> =>
    {
        return ActorUtils.fetchActorWithPermissions<IUser>(
            (id: string, options: FindOptions): Promise<IUser> => this.fetchById({ id }, options),
            userId
        );
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
