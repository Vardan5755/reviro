import { Constants } from "@common/io/Constants";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { ReviewDataValidator } from "@modules/review-service/services/validator/ReviewDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating reviewer data using Joi schemas.
 */
export class ReviewerDataValidator
{
    /**
     * Schema for validating the request body of creating a reviewer.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the request body of getting a reviewer by email.
     */
    private static getReviewerByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the request body of deleting a reviewer by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of get  reviewer by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of updating a reviewer.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the request body of getting a reviewer by Google ID.
     */
    private static getReviewerByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the output of a reviewer.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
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
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a reviewer attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        reviewer_id: joi.string().uuid({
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
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        locations: joi.array().items(LocationDataValidator.outputSchema).allow(Constants.NULL),
        reviews: joi.array().items(ReviewDataValidator.outputSchema).allow(Constants.NULL),
        roles: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH)).allow(Constants.NULL),
        groups: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH)).allow(Constants.NULL),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk reviewer.
     */
    private static outputReviewerSchema: ObjectSchema = joi.object({
        data: joi.array().items(ReviewerDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all reviewer attributes.
     */
    private static outputReviewerAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(ReviewerDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a reviewer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the request body for getting a reviewer with email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchReviewerByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.getReviewerByEmailRequestBodySchema);
    }

    /**
     * Validates the request body for getting a reviewer with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchReviewerByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.getReviewerByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get reviewer by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the request body for updating a reviewer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the request params for updating a reviewer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a reviewer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of reviewer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.outputReviewerSchema);
    }

    /**
     * Validates the output of list of reviewers with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewerDataValidator.outputReviewerAttributesSchema);
    }
}
