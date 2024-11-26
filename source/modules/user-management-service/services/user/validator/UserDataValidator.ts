import {
    LocationDataValidator
} from "@modules/location-management-service/services/location/validator/LocationDataValidator";
import {
    ReviewDataValidator
} from "@modules/review-management-service/services/validator/ReviewDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating user data using Joi schemas.
 */
export class UserDataValidator
{
    /**
     * Schema for validating the request body of creating a user.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(255),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        first_name: joi.string().max(255).required(),
        image: joi.binary().allow(null).allow(""),
        last_name: joi.string().max(255).required(),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(255)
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
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of get  user by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of updating a user.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required(),
        google_id: joi.string().max(255),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }),
        image: joi.binary().allow(null).allow(""),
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
        user_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        google_id: joi.string().max(255),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        first_name: joi.string().max(255).required(),
        password: joi.string().max(255).allow(null).allow(""),
        image: joi.binary().allow(null).allow(""),
        last_name: joi.string().max(255).required(),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(255),
        locations: joi.array().items(LocationDataValidator.outputSchema),
        reviews: joi.array().items(ReviewDataValidator.outputSchema),
        roles: joi.array().items(
            joi.object({
                role_id: joi.string(),
                name: joi.string(),
                permissions: joi.array().items(
                    joi.object({
                        permission_id: joi.string(),
                        name: joi.string(),
                        tag: joi.string()
                    })
                )
            })
        ),
        groups: joi.array().items(
            joi.object({
                group_id: joi.string(),
                name: joi.string(),
                roles: joi.array().items(
                    joi.object({
                        role_id: joi.string(),
                        name: joi.string(),
                        permissions: joi.array().items(
                            joi.object({
                                permission_id: joi.string(),
                                name: joi.string(),
                                tag: joi.string()
                            })
                        )
                    })
                )
            })),
        permissions: joi.array().items(joi.object().max(255)),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });
    /**
     * Schema for validating the output of a user attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        google_id: joi.string().max(255).allow(null).allow(""),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        first_name: joi.string().max(255).allow(null).allow(""),
        last_name: joi.string().max(255).allow(null).allow(""),
        email: joi.string().email().allow(null).allow(""),
        profile_picture: joi.string().max(255).allow(null).allow(""),
        locations: joi.array().items(LocationDataValidator.outputSchema).allow(null),
        reviews: joi.array().items(ReviewDataValidator.outputSchema).allow(null),
        roles: joi.array().items(joi.string().max(255)).allow(null),
        groups: joi.array().items(joi.string().max(255)).allow(null),
        created_at: joi.number().allow(null).allow(""),
        updated_at: joi.number().allow(null).allow("")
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

    /**
     * Validates the output of list of users with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, UserDataValidator.outputUserAttributesSchema);
    }
}
