import { Constants } from "@common/io/Constants";
import { GroupDataValidator } from "@modules/auth-service/role-management/services/groups/validator/GroupDataValidator";
import { RoleDataValidator } from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { ReviewDataValidator } from "@modules/review-service/services/validator/ReviewDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { PasswordValidator } from "@modules/auth-service/controllers/validator/PasswordValidator";

/**
 * Class for validating user data using Joi schemas.
 */
export class UserDataValidator
{
    /**
     * Schema for validating the request body of creating a user.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        parent_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        password: PasswordValidator.strongPasswordValidationSchema.allow(Constants.NULL, Constants.EMPTY_STRING),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH),
        is_active: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING).default(true),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING).default(true),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH),
        roles: joi.array().items(RoleDataValidator.assignRoleRequestBodySchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        groups: joi.array().items(GroupDataValidator.assignGroupRequestBodySchema).allow(Constants.NULL, Constants.EMPTY_STRING)
    }).or("roles", "groups");

    /**
     * Schema for validating the request body of getting a user by email.
     */
    private static getUserByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the request body of deleting a user by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get user by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a user.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        is_active: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        password: PasswordValidator.strongPasswordValidationSchema.allow(Constants.NULL),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        roles: joi.array().items(RoleDataValidator.assignRoleRequestBodySchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        groups: joi.array().items(GroupDataValidator.assignGroupRequestBodySchema).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of getting a user by Google ID.
     */
    private static getUserByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the output of a user.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        parent_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        is_active: joi.boolean().required(),
        is_editable: joi.boolean().required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        locations: joi.array().items(LocationDataValidator.outputSchema),
        reviews: joi.array().items(ReviewDataValidator.outputSchema),
        roles: joi.array().items(RoleDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        groups: joi.array().items(GroupDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a user attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        parent_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        is_active: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        locations: joi.array().items(LocationDataValidator.outputSchema.allow(Constants.NULL)).allow(Constants.NULL),
        reviews: joi.array().items(ReviewDataValidator.outputSchema.allow(Constants.NULL)).allow(Constants.NULL),
        roles: joi.array().items(RoleDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        groups: joi.array().items(GroupDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk user.
     */
    private static outputUserSchema: ObjectSchema = joi.object({
        data: joi.array().items(UserDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all user attributes.
     */
    private static outputUserAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(UserDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the request body for getting a user with email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchUserByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.getUserByEmailRequestBodySchema);
    }

    /**
     * Validates the request body for getting a user with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchUserByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.getUserByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get user by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a user.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.fetchByIdRequestBodySchema);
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
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputUserSchema);
    }

    /**
     * Validates the output of list of users with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputUserAttributesSchema);
    }

    /**
     * Validates the output of a user single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputAttributesSchema);
    }
}
