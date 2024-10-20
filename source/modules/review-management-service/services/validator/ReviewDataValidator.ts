import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating review data using Joi schemas.
 */
export class ReviewDataValidator
{
    /**
     * Schema for validating the request body of creating a review.
     */
    private static createReviewRequestBodySchema: ObjectSchema = joi.object().keys({
        comment: joi.string().required(),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        user_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        is_paid: joi.boolean().required()
    });

    /**
     * Schema for validating the request body of Google a reviews.
     */
    private static getGoogleReviewsRequestBody: ObjectSchema = joi.object().keys({
        author_name: joi.string().max(255).required(),
        author_url: joi.string().max(255).required(),
        text: joi.string().required(),
        time: joi.number().required(),
        rating: joi.number()
    });

    /**
     * Schema for validating the request body of deleting a review by id.
     */
    private static deleteReviewRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  review by id.
     */
    private static getReviewByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  review by id.
     */
    private static getReviewByCustomerIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  review by id.
     */
    private static getReviewByPlaceIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of updating a review.
     */
    private static updateReviewRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        comment: joi.string(),
        is_paid: joi.string().max(255),
        user_id: joi.string().uuid({ version: "uuidv4", separator: "-" }),
        review_id: joi.string().uuid({ version: "uuidv4", separator: "-" })
    });

    /**
     * Schema for validating the output of a review.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        review_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        user_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        comment: joi.string().required(),
        is_paid: joi.boolean().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk review.
     */
    private static outputReviewSchema: ArraySchema = joi.array().items(ReviewDataValidator.outputSchema);

    /**
     * Schema for validating the request body of bulk inserting reviews
     */
    private static bulkInsertReviewRequestBodySchema: ArraySchema = joi.array().items(ReviewDataValidator.createReviewRequestBodySchema);

    /**
     * Validates the request body for creating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateReviewRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.createReviewRequestBodySchema);
    }

    /**
     * Validates the request body for creating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGoogleReviewsRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.getGoogleReviewsRequestBody);
    }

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
    public static validateDeleteReviewRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.deleteReviewRequestBodySchema);
    }

    /**
     * Validates the output after get review by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetReviewByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.getReviewByIdRequestBodySchema);
    }

    /**
     * Validates the output after get customer by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetReviewByCustomerIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.getReviewByCustomerIdRequestBodySchema);
    }

    /**
     * Validates the output after get by place id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetReviewByPlaceIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.getReviewByPlaceIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a review.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateReviewRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.updateReviewRequestBodySchema);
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
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, ReviewDataValidator.outputReviewSchema);
    }
}
