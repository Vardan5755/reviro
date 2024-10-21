import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating user data using Joi schemas.
 */
export class UserDataValidator
{
    /**
     * Schema for validating the request body of creating a user.
     */
    private static createUserRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(255).required(),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).allow("").allow(null),
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of getting a user by email.
     */
    private static getUserByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the request body of deleting a user by id.
     */
    private static deleteUserRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of get  user by id.
     */
    private static getUserByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of updating a user.
     */
    private static updateUserRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required(),
        google_id: joi.string().max(255),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }),
        first_name: joi.string().max(255),
        last_name: joi.string().max(255),
        email: joi.string().email(),
        profile_picture: joi.string().max(255)
    });

    /**
     * Schema for validating the request body of getting a user by Google ID.
     */
    private static getUserByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the output of a user.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        google_id: joi.string().max(255).required(),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).allow("").allow(null),
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(255).required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk user.
     */
    private static outputUserSchema: ArraySchema = joi.array().items(UserDataValidator.outputSchema);

    /**
     * Validates the request body for creating a user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateUserRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.createUserRequestBodySchema);
    }

    /**
     * Validates the request body for getting a user with email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetUserByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.getUserByEmailRequestBodySchema);
    }

    /**
     * Validates the request body for getting a user with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetUserByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.getUserByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteUserRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.deleteUserRequestBodySchema);
    }

    /**
     * Validates the output after get user by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetUserByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.getUserByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateUserRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.updateUserRequestBodySchema);
    }

    /**
     * Validates the output of a user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputUserSchema);
    }
}
