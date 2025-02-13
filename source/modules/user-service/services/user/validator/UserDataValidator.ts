import { Constants } from "@common/io/Constants";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import {
    ReviewDataValidator
} from "@modules/review-service/services/validator/ReviewDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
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
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(null, ""),
        password: joi.string().required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH)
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
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  user by id.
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
        image: joi.string().allow(null, ""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        email: joi.string().email().allow(null, ""),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")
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
    private static outputSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        image: joi.string().allow(null, ""),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        email: joi.string().email().required(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        landline_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        locations: joi.array().items(LocationDataValidator.outputSchema),
        reviews: joi.array().items(ReviewDataValidator.outputSchema),
        roles: joi.array().items(
            joi.object({
                role_id: joi.string().uuid({
                    version: Constants.UUIDV4,
                    separator: Constants.SEPARATOR
                }),
                name: joi.string(),
                permissions: joi.array().items(
                    joi.object({
                        permission_id: joi.string().uuid({
                            version: Constants.UUIDV4,
                            separator: Constants.SEPARATOR
                        }),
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
                        role_id: joi.string().uuid({
                            version: Constants.UUIDV4,
                            separator: Constants.SEPARATOR
                        }),
                        name: joi.string(),
                        permissions: joi.array().items(
                            joi.object({
                                permission_id: joi.string().uuid({
                                    version: Constants.UUIDV4,
                                    separator: Constants.SEPARATOR
                                }),
                                name: joi.string(),
                                tag: joi.string()
                            })
                        )
                    })
                )
            })),
        permissions: joi.array().items(joi.object().max(Constants.MAX_STRING_LENGTH)),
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
        }).allow(null, ""),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        email: joi.string().email().allow(null, ""),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        locations: joi.array().items(LocationDataValidator.outputSchema.allow(null)).allow(null),
        reviews: joi.array().items(ReviewDataValidator.outputSchema.allow(null)).allow(null),
        roles: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")).allow(null),
        groups: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")).allow(null),
        created_at: joi.number().allow(null, ""),
        updated_at: joi.number().allow(null, "")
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
