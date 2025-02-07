import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating review data using joi schemas.
 */
export class OutscraperWebhookDataValidator
{
    /**
     * Schema for validating the request body of creating a review.
     */
    private static webhookResponseSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        user_id: joi.string().required(),
        status: joi.string().valid("SUCCESS", "FAILED").required(),
        api_task: joi.boolean().required(),
        results_location: joi.string().allow(null, ""),
        quota_usage: joi.array()
            .items(
                joi.object({
                    product_name: joi.string().required(),
                    quantity: joi.number().integer().positive().required()
                })
            ).required()
    });

    /**
     * Schema for validating the response of requesting reviews.
     */
    private static requestReviewsResponseSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        status: joi.string().valid("Success", "Failure", "Pending").required(),
        data: joi.array().items(
            joi.object({
                name: joi.string().allow(null, ""),
                full_address: joi.string().allow(null, ""),
                rating: joi.number().min(0).max(5).allow(null),
                reviews: joi.number().integer().min(0).allow(null),
                reviews_data: joi.array().items(
                    joi.object({
                        google_id: joi.string().required(),
                        author_link: joi.string().uri().required(),
                        author_title: joi.string().required(),
                        author_id: joi.string().required(),
                        author_image: joi.string().uri().required(),
                        review_text: joi.string().allow(null, ""),
                        review_link: joi.string().uri().allow(null),
                        owner_answer: joi.string().allow(null),
                        owner_answer_timestamp: joi.number().allow(null),
                        owner_answer_timestamp_datetime_utc: joi.string().allow(null),
                        review_rating: joi.number().min(1).max(5).allow(null),
                        review_timestamp: joi.number().required(),
                        review_datetime_utc: joi.string().required(),
                        review_likes: joi.number().min(0).allow(null),
                        reviews_id: joi.string().allow(null)
                    })
                ).required(),
                google_id: joi.string().required(),
                place_id: joi.string().required(),
                reviews_link: joi.string().uri().allow(null),
                reviews_id: joi.string().allow(null),
                location_link: joi.string().uri().allow(null)
            })
        ).required()
    });

    /**
     * Validate bulk output of list of reviews.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateWebhookResponse(data: {}): ValidationResult
    {
        return setupValidator(data, OutscraperWebhookDataValidator.webhookResponseSchema);
    }

    /**
     * Validate the response of requesting reviews.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateRequestReviewsResponse(data: {}): ValidationResult
    {
        return setupValidator(data, OutscraperWebhookDataValidator.requestReviewsResponseSchema);
    }
}
