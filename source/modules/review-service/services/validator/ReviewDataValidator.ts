import { Constants } from "@common/io/Constants";
import { ReviewConstants } from "@modules/review-service/services/io/ReviewConstants";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating review data using Joi schemas.
 */
export class ReviewDataValidator
{
    /**
     * Schema for validating the request body of creating a review.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).default(ReviewConstants.BAD),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).default(ReviewConstants.REVIRO),
        rating: joi.number().required(),
        locale: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        text: joi.string().required().allow(Constants.NULL, Constants.EMPTY_STRING),
        time: joi.number().default(null)
    });

    /**
     * Schema for validating the request body of creating a review.
     */
    private static bulkCreateRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        review_hash: joi.string().required(),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).default(ReviewConstants.BAD),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).default(ReviewConstants.REVIRO),
        payable: joi.boolean().required(),
        rating: joi.number().required(),
        author_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        text: joi.string().required().allow(Constants.NULL, Constants.EMPTY_STRING),
        time: joi.number().required()
    });

    /**
     * Schema for validating the request body of deleting a review by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  review by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get review by heroboard id.
     */
    private static fetchByHeroboardIdRequestBodySchema: ObjectSchema = joi.object().keys({
        heroboard_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of updating a review.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        text: joi.string(),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        })
    });

    /**
     * Schema for validating the response of a review task.
     */
    private static reviewTaskResponseSchema: ObjectSchema = joi.object().keys({
        status: joi.string().required(),
        id: joi.string().required(),
        results_location: joi.string().required()
    });

    /**
     * Schema for validating the output of a review.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        review_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).required(),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).required(),
        payable: joi.boolean().required(),
        author_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        certificate: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        text: joi.string().required().allow(Constants.NULL, Constants.EMPTY_STRING),
        time: joi.number().required(),
        rating: joi.number().required(),
        review_hash: joi.string().required(),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(Constants.NULL, Constants.EMPTY_STRING),
            email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
            first_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            last_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }).allow(Constants.NULL),
        location: joi.object().keys({
            name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            heroboard_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            is_heroboard_active: joi.boolean().allow(Constants.NULL)
        }).allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of all review attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        review_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).allow(Constants.NULL, Constants.EMPTY_STRING),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).allow(Constants.NULL, Constants.EMPTY_STRING),
        payable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        author_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        certificate: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        text: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        review_hash: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        rating: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(Constants.NULL, Constants.EMPTY_STRING),
            email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
            first_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            last_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }).allow(Constants.NULL),
        location: joi.object().keys({
            name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            heroboard_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            is_heroboard_active: joi.boolean().allow(Constants.NULL)
        }).allow(Constants.NULL),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk review.
     */
    private static outputReviewSchema: ObjectSchema = joi.object({
        data: joi.array().items(ReviewDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all review attributes.
     */
    private static outputReviewAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(ReviewDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the request body of bulk inserting reviews
     */
    private static bulkInsertReviewRequestBodySchema: ArraySchema = joi.array().items(ReviewDataValidator.bulkCreateRequestBodySchema);

    /**
     * Validates the request body for creating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.createRequestBodySchema);
    }

    /**
     * Schema for validating the output of a bulk review.
     */
    private static outputBulkReviewSchema: ArraySchema = joi.array().items(ReviewDataValidator.outputSchema);

    /**
     * Validates the request body for creating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBulkInsertReviewsRequestBody(data: {}[]): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.bulkInsertReviewRequestBodySchema);
    }

    /**
     * Validates the output after delete by id review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get review by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after get review by heroboard id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByHeroboardIdRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.fetchByHeroboardIdRequestBodySchema);
    }

    /**
     * Validates the request body for updating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the request params for updating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a review task.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateReviewTaskResponse(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.reviewTaskResponseSchema);
    }

    /**
     * Validates the output of a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.outputReviewSchema);
    }

    /**
     * Validates the output of list of reviews with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.outputReviewAttributesSchema);
    }

    /**
     * Validate bulk output of list of reviews.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputBulkValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.outputBulkReviewSchema);
    }
}
