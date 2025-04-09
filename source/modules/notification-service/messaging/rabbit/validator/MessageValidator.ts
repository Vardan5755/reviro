import { Constants } from "@common/io/Constants";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class responsible for validating message payloads.
 */
export class MessageValidator
{
    /**
     * Schema for validating a base event.
     * @private
     */
    public static baseEventSchema: ObjectSchema = joi.object().keys({
        eventName: joi.string().valid(...Object.values(Actions)).required(),
        eventData: joi.any().required()
    });

    /**
     * Schema for validating an update metrics message.
     * @private
     */
    private static updateMetricsArraySchema: ArraySchema = joi.array().items(
        joi.object().keys({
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
            author_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            text: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING).required(),
            time: joi.number(),
            rating: joi.number(),
            review_hash: joi.string().required(),
            reviewer: joi.object().keys({
                reviewer_id: joi.string().uuid({
                    version: Constants.UUIDV4,
                    separator: Constants.SEPARATOR
                }).allow(Constants.NULL, Constants.EMPTY_STRING),
                email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING)
            }).allow(Constants.NULL),
            created_at: joi.number().allow(Constants.NULL),
            updated_at: joi.number().allow(Constants.NULL)
        })).required();

    /**
     * Schema for validating create a payment message.
     * @private
     */
    private static createPaymentArraySchema: ArraySchema = joi.array().items(PaymentDataValidator.createPaymentSchema).min(1).required();

    /**
     * Validates an update metrics message.
     *
     * @param data
     */
    public static validateUpdateMetrics(data: {} | {}[]): ValidationResult
    {
        return setupValidator(data, MessageValidator.updateMetricsArraySchema);
    }

    /**
     * Validates a create payment message.
     *
     * @param data
     */
    public static validateCreatePayment(data: {} | {}[]): ValidationResult
    {
        return setupValidator(data, MessageValidator.createPaymentArraySchema);
    }

    /**
     * Schema for validating an increment subscription quantity message.
     * @private
     */
    public static validateIncrementSubscriptionQuantity(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.incrementSubscriptionQuantitySchema);
    }

    /**
     * Schema for validating a payment message base.
     *
     * @private
     */
    public static validateBaseEvent(data: {}): ValidationResult
    {
        return setupValidator(data, MessageValidator.baseEventSchema, false);
    }
}
