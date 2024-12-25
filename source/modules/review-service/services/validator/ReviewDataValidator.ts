import { Constants } from "@common/io/Constants";
import { IPlaceResponse } from "@modules/review-service/services/io/IReview";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, {
    ArraySchema,
    ObjectSchema,
    ValidationErrorItem,
    ValidationResult
} from "joi";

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
        rating: joi.number().required(),
        author_name: joi.string().allow("").allow(null),
        author_url: joi.string().allow("").allow(null),
        text: joi.string().required(),
        time: joi.number().required(),
        is_paid: joi.boolean().required()
    });

    /**
     * Schema for validating the request body of Google a reviews.
     */
    private static getGoogleReviewRequestBody: ObjectSchema = joi.object().keys({
        author_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        author_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        text: joi.string().allow("").allow(null).required(),
        time: joi.number().required(),
        rating: joi.number()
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
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        text: joi.string(),
        is_paid: joi.string().max(Constants.MAX_STRING_LENGTH),
        reviewer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        })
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
        author_name: joi.string().required(),
        author_url: joi.string().required(),
        text: joi.string().required(),
        time: joi.number(),
        rating: joi.number(),
        review_hash: joi.string().required(),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(null).allow(""),
            email: joi.string().email().allow(null).allow("")
        }).allow(null),
        location: joi.object().keys({
            name: joi.string().allow("").allow(null)
        }).allow(null),
        is_paid: joi.boolean().required(),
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
        sentiment: joi.string().valid(ReviewConstants.GOOD, ReviewConstants.BAD),
        source: joi.string().valid(ReviewConstants.GOOGLE, ReviewConstants.REVIRO),
        author_name: joi.string().allow("").allow(null),
        author_url: joi.string().allow("").allow(null),
        text: joi.string().allow("").allow(null),
        review_hash: joi.string().allow("").allow(null),
        is_paid: joi.boolean().allow("").allow(null),
        rating: joi.number(),
        reviewer: joi.object().keys({
            reviewer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(null).allow(""),
            email: joi.string().email().allow(null).allow("")
        }).allow(null),
        location: joi.object().keys({
            name: joi.string().allow("").allow(null)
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
    private static bulkInsertReviewRequestBodySchema: ArraySchema = joi.array().items(ReviewDataValidator.createRequestBodySchema);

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
     * Validates the request body for creating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGoogleReviewsRequestBody(data: {}): {
        value: IPlaceResponse;
        errors: ValidationErrorItem[] | null;
    }
    {
        const errors: ValidationErrorItem[] = [];

        const validatedData = data["reviews"]
            .map((item: {}) =>
            {
                const {
                    error,
                    value
                } = setupValidator(item, ReviewDataValidator.getGoogleReviewRequestBody);

                if (error)
                {
                    errors.push(...error.details);

                    return null;
                }

                return value;
            }).filter(Boolean);

        const validatedRating: ValidationResult<number> = joi.number().validate(data["rating"]);

        return {
            value: {
                reviews: validatedData,
                rating: validatedRating.value
            },
            errors: errors.length ? errors : null
        };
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
    public static validateFetchByHeroboardIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.fetchByHeroboardIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.updateRequestBodySchema);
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
