import { ValidationTypes } from "@common/io/ResponseTypes";
import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";

import { IUser } from "@modules/user-management-service/services/io/IUser";
import {
    UserManagementService
} from "@modules/user-management-service/services/user/UserManagementService";
import {
    UserDataValidator
} from "@modules/user-management-service/services/user/validator/UserDataValidator";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import bcrypt from "bcrypt";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing users.
 */
export class UserManagementServiceImpl implements UserManagementService
{
    private static instance: UserManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of UserManagementRouter.
     *
     * @returns The singleton instance of UserManagementRouter.
     */
    public static getInstance(): UserManagementService
    {
        if (!UserManagementServiceImpl.instance)
        {
            UserManagementServiceImpl.instance = new UserManagementServiceImpl(Enforce);
        }

        return UserManagementServiceImpl.instance;
    }

    /**
     * Creates a new user.
     *
     * @param body - The request body containing user data.
     * @returns The created user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user creation fails.
     */
    public async create(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: User;

        validation.value.password = await bcrypt.hash(validation.value.password, 10);

        try
        {
            user = await User.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create user with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <IUser> this.validateOutput(user.dataValues);
    };

    /**
     * Deletes a user by ID.
     *
     * @param body - The request body containing user ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = UserDataValidator.validateDeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await User.destroy({ where: { user_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete user with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a user.
     *
     * @param body - The request body containing user data.
     * @returns The updated user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user update fails.
     */
    public async update(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedUser: User;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedUser]
            ] = await User.update(updatedValues, {
                where: { user_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create user with error:  ${error.message}`);
        }

        if (updatedCount === 0)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        return <IUser> this.validateOutput(updatedUser.dataValues);
    }

    /**
     * Gets a user by ID.
     *
     * @param body - The request body containing user ID.
     * @param options - The options to use when finding the user.
     * @returns The user with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: User;

        try
        {
            user = await User.findByPk(validation.value.id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${error.message}`);
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${validation.value.id} not found.`);
        }

        return <IUser> this.validateOutput(user.toJSON<IUser>());
    };

    /**
     * Gets a user by Email.
     *
     * @param body - The request body containing email.
     * @param shouldThrow
     * @returns The user with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateFetchUserByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: User;

        try
        {
            user = await User.findOne({ where: { email: validation.value.email } });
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

        return <IUser> this.validateOutput(user.dataValues);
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

        return <IUser> this.validateOutput(user.dataValues);
    };

    /**
     * Fetches all users.
     *
     * @returns An array of all users.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IUser>>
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

        let users: IPaginatedResult<User>;

        try
        {
            users = await PaginationUtils.paginate(User, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all users with error:  ${error.message}`);
        }

        const plainUsers: IUser[] = [];

        for (const user of users.data)
        {
            plainUsers.push(user.toJSON<IUser>());
        }

        return <IPaginatedResult<IUser>> this.validateOutput({
            data: plainUsers,
            pages: users.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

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
            [ValidationTypes.ATTRIBUTES]: UserDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](user);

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
