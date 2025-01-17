import { Constants } from "@common/io/Constants";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { v4 as uuidv4 } from "uuid";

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
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).default(uuidv4()),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).default(ReviewConstants.BAD),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).default(ReviewConstants.REVIRO),
        rating: joi.number().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        text: joi.string().required().allow(null).allow(""),
        time: joi.number().default(Date.now())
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
        first_name: joi.string().allow("").allow(null),
        last_name: joi.string().allow("").allow(null),
        author_url: joi.string().allow("").allow(null),
        text: joi.string().required().allow(null).allow(""),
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
        }).allow("").allow(null),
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
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        author_url: joi.string().allow("").allow(null),
        certificate: joi.string().allow("").allow(null),
        text: joi.string().required().allow(null).allow(""),
        time: joi.number().required(),
        rating: joi.number().required(),
        review_hash: joi.string().required(),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(null).allow(""),
            email: joi.string().email().allow(null).allow("")
        }).allow(null),
        location: joi.object().keys({
            name: joi.string().allow("").allow(null),
            heroboard_name: joi.string().allow("").allow(null),
            is_heroboard_active: joi.boolean().allow(null)
        }).allow(null),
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
        }).allow("").allow(null),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow("").allow(null),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow("").allow(null),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow("").allow(null),
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD).allow("").allow(null),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO).allow("").allow(null),
        payable: joi.boolean().allow("").allow(null),
        first_name: joi.string().allow("").allow(null),
        last_name: joi.string().allow("").allow(null),
        author_url: joi.string().allow("").allow(null),
        certificate: joi.string().allow("").allow(null),
        text: joi.string().allow("").allow(null),
        review_hash: joi.string().allow("").allow(null),
        rating: joi.number().allow("").allow(null),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(null).allow(""),
            email: joi.string().email().allow(null).allow("")
        }).allow(null),
        location: joi.object().keys({
            name: joi.string().allow("").allow(null),
            heroboard_name: joi.string().allow("").allow(null),
            is_heroboard_active: joi.boolean().allow(null)
        }).allow(null),
        created_at: joi.number().allow("").allow(null),
        updated_at: joi.number().allow("").allow(null)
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
