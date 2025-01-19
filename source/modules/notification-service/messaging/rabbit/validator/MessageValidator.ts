import { Constants } from "@common/io/Constants";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    ShippingDataValidator
} from "@modules/payment-service/services/shipping/validator/ShippingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-service/services/subscription/validator/SubscriptionDataValidator";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ValidationResult } from "joi";

/**
 * Class responsible for validating message payloads.
 */
export class MessageValidator
{
    /**
     * Schema for validating an update metrics message.
     * @private
     */
    private static updateMetricsArraySchema: ArraySchema = joi.array().items(
        joi.object().keys({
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
            first_name: joi.string().required(),
            last_name: joi.string().required(),
            author_url: joi.string().allow(null).allow(""),
            text: joi.string().allow(null).allow("").required(),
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
            created_at: joi.number().allow(null),
            updated_at: joi.number().allow(null)
        })).required();

    /**
     * Schema for validating a create payment message.
     * @private
     */
    private static createPaymentSchema: ArraySchema = joi.array().items(joi.object().keys({
        action: joi.string().valid(Actions.CREATE_PAYMENT).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        stripe_id: joi.string().allow("").allow(null).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        phone: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            price_id: joi.string().required()
        }).default([]),
        subscription: SubscriptionDataValidator.outputSchema.required(),
        shipping: ShippingDataValidator.outputSchema.required()
    })).min(1).required();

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
        return setupValidator(data, MessageValidator.createPaymentSchema);
    }
}
