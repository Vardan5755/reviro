import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating review data using joi schemas.
 */
export class WebhookDataValidator
{
    /**
     * Schema for validating the request body of creating a review.
     */
    private static webhookResponseSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        status: joi.string().valid("Success", "Failure").required(),
        data: joi.array().items(
            joi.object({
                name: joi.string().required(),
                full_address: joi.string().required(),
                rating: joi.number().min(0).max(5).required(),
                reviews: joi.number().integer().min(0).required(),
                reviews_data: joi.array().items(
                    joi.object({
                        google_id: joi.string().required(),
                        author_link: joi.string().uri().required(),
                        author_title: joi.string().required(),
                        author_id: joi.string().required(),
                        author_image: joi.string().uri().required(),
                        review_text: joi.string().allow(null, "").optional(),
                        review_img_url: joi.string().uri().allow(null).optional(),
                        review_img_urls: joi.array().items(joi.string().uri().required()).optional(),
                        owner_answer: joi.string().allow(null).optional(),
                        owner_answer_timestamp: joi.number().allow(null).optional(),
                        owner_answer_timestamp_datetime_utc: joi.string().allow(null).optional(),
                        review_link: joi.string().uri().required(),
                        review_rating: joi.number().min(1).max(5).required(),
                        review_timestamp: joi.number().required(),
                        review_datetime_utc: joi.string().required(),
                        review_likes: joi.number().min(0).required(),
                        reviews_id: joi.string().required()
                    })
                ).required(),
                google_id: joi.string().required(),
                place_id: joi.string().required(),
                reviews_link: joi.string().uri().required(),
                reviews_id: joi.string().required(),
                reviews_per_score: joi.object({
                    "1": joi.number().min(0).required(),
                    "2": joi.number().min(0).required(),
                    "3": joi.number().min(0).required(),
                    "4": joi.number().min(0).required(),
                    "5": joi.number().min(0).required()
                }).required(),
                location_link: joi.string().uri().required()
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
        return setupValidator(data, WebhookDataValidator.webhookResponseSchema);
    }
}
