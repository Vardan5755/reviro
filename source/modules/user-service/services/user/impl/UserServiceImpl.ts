import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";

import { IUser } from "@modules/user-service/services/io/IUser";
import { UserService } from "@modules/user-service/services/user/UserService";
import {
    UserDataValidator
} from "@modules/user-service/services/user/validator/UserDataValidator";
import { ImageUtils } from "@utils/image/ImageUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { PasswordPayload } from "@utils/password/io/PasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing users.
 */
export class UserServiceImpl implements UserService
{
    private static instance: UserService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of UserRouter.
     *
     * @returns The singleton instance of UserRouter.
     */
    public static getInstance(): UserService
    {
        if (!UserServiceImpl.instance)
        {
            UserServiceImpl.instance = new UserServiceImpl(Enforce);
        }

        return UserServiceImpl.instance;
    }

    /**
     * Creates a new user.
     *
     * @param body - The request body containing user data.
     * @returns The created user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user creation fails.
     */
    public async create(body: Partial<IUser>): Promise<IUser>
    {
        let user: User;

        body.password = (await PasswordUtils.generatePassword(body.password)).hashedPassword;

        try
        {
            user = await User.create(body);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create user with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <IUser> this.validateOutput(user.toJSON<IUser>());
    };

    /**
     * Deletes a user by ID.
     *
     * @param body - The request body containing user ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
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
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${id} not found.`);
        }

        try
        {
            await ImageUtils.deleteImage(user.image);
            await user.destroy({ force: true });
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete customer images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        return { id };
    };

    /**
     * Updates a user.
     *
     * @param body - The request body containing user data.
     * @returns The updated user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user update fails.
     */
    public async update(body: Partial<IUser>): Promise<IUser>
    {
        const { id, ...updatedValues } = body;

        let updatedUser: User;

        try
        {
            updatedUser = await User.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update user with error:  ${error.message}`);
        }

        if (!updatedUser)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        if (updatedValues.password)
        {
            try
            {
                const hashedPassword: PasswordPayload = await PasswordUtils.generatePassword(updatedValues.password);
                updatedValues.password = hashedPassword.hashedPassword;
            }
            catch (error)
            {
                throw new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${error.message}`);
            }
        }

        if (updatedValues.image)
        {
            updatedValues.image = await ImageUtils.updateImage(updatedUser.image, updatedValues.image);
        }

        await updatedUser.update(updatedValues);

        return <IUser> this.validateOutput(updatedUser.toJSON<IUser>());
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
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<IUser>
    {
        const { id } = body;
        let user: User;

        try
        {
            user = await User.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${error.message}`);
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        return <IUser> this.validateOutput(user.toJSON<IUser>());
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

        return <IUser> this.validateOutput(user.toJSON<IUser>(), Object.keys(options).length ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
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

        return <IUser> this.validateOutput(user.toJSON<IUser>());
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

        let users: IPaginatedResult<IUser>;

        try
        {
            users = await PaginationUtils.paginate<User, IUser>(User, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all users with error:  ${error.message}`);
        }

        return <IPaginatedResult<IUser>> this.validateOutput(users, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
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
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
