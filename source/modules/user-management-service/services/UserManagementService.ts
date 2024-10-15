import { ValidationResult } from "joi";

import { IUser } from "./io/IUser";
import { UserDataValidator } from "./validator/UserDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import User from "../../../config/db/models/User";
import { ServerError } from "../../../errors/ServerError";
import bcrypt from "bcrypt";

/**
 * Service class for managing users.
 */
export class UserManagementService
{
    private static instance: UserManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use UserManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of UserManagementRouter.
     *
     * @returns The singleton instance of UserManagementRouter.
     */
    public static getInstance(): UserManagementService
    {
        if (!UserManagementService.instance)
        {
            UserManagementService.instance = new UserManagementService(Enforce);
        }

        return UserManagementService.instance;
    }

    /**
     * Creates a new user.
     *
     * @param body - The request body containing user data.
     * @returns The created user.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user creation fails.
     */
    public async createUser(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateCreateUserRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: User;

        if (validation.value.password)
        {
            validation.value.password = await bcrypt.hash(validation.value.password, 10);
        }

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
    public async deleteUser(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = UserDataValidator.validateDeleteUserRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number | null;

        try
        {
            deleteCount = await User.destroy({ where: { user_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete user with error:  ${error.message}`);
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
    public async updateUser(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateUpdateUserRequestBody(body);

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
     * @returns The user with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async getUserById(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateGetUserByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: User;

        try
        {
            user = await User.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${error.message}`);
        }

        return <IUser> this.validateOutput(user.dataValues);
    };

    /**
     * Gets a user by Email.
     *
     * @param body - The request body containing email.
     * @returns The user with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async getUserByEmail(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateGetUserByEmailRequestBody(body);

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
            return null;
        }

        return <IUser> this.validateOutput(user.dataValues);
    };

    /**
     * Gets a user by google ID.
     *
     * @param body - The request body containing google ID.
     * @returns The user with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async getUserByGoogleId(body: {}): Promise<IUser>
    {
        const validation: ValidationResult = UserDataValidator.validateGetUserByGoogleIdRequestBody(body);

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
            throw new ServerError(ServerError.INTERNAL, `Failed to find user with email ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!user)
        {
            return user;
        }

        return <IUser> this.validateOutput(user.dataValues);
    };

    /**
     * Gets all users with the stops and users associated to it.
     *
     * @returns An array of all users.
     * @throws ServerError if user retrieval fails.
     */
    public async getUsers(): Promise<IUser[]>
    {
        let users: User[];

        try
        {
            users = await User.findAll();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all users with error:  ${error.message}`);
        }

        const userList: IUser[] = [];

        for (let user of users)
        {
            userList.push(user.get({ plain: true }));
        }

        return <Array<IUser>> this.validateOutput(userList);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param user
     */
    private validateOutput(user: User | IUser[]): IUser | IUser[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(user):
                outputValidation = UserDataValidator.outputArrayValidate(<Array<IUser>>user);
                break;
            default:
                outputValidation = UserDataValidator.outputValidate(user);
                break;
        }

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
