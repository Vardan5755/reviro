import { Constants } from "@common/io/Constants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { IntervalCount } from "../../io/ISubscription";

/**
 * Class for validating subscription data using Joi schemas.
 */
export class SubscriptionDataValidator
{
    /**
     * Schema for validating the request body of create subscription.
     */
    public static createSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        duration: joi.number().required(),
        start_date: joi.number().required(),
        trial_duration: joi.number().allow(null),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(null).allow(""),
        licence_billing_cycle: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            price_id: joi.string().required()
        }).default([])
    });

    /**
     * Schema for validating the request body of subscription when onboarding a customer.
     *
     * @private
     */
    public static subscriptionOnboardingSchema: ObjectSchema = joi.object().keys({
        duration: joi.number().required(),
        start_date: joi.number().required(),
        trial_duration: joi.number().allow(null),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(null).allow(""),
        licence_billing_cycle: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            price_id: joi.string().required()
        }).default([])
    });

    /**
     * Schema for validating the request body of subscription when creating checkout session
     *
     * @private
     */
    public static subscriptionCheckoutSessionSchema: ObjectSchema = joi.object().keys({
        duration: joi.number().required(),
        start_date: joi.number().required(),
        trial_duration: joi.number().allow(null),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(null).allow(""),
        licence_billing_cycle: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            price_id: joi.string().required()
        }).default([])
    });

    /**
     * Schema for validating the request body of delete subscription.
     */
    private static deleteSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of update subscription.
     */
    public static updateSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        trial_duration: joi.number(),
        duration: joi.number(),
        start_date: joi.number(),
        licence_fee: joi.number(),
        currency: joi.string(),
        price_id: joi.string(),
        social_contribution_fee: joi.string(),
        licence_billing_cycle: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the request body of get  subscription by id.
     */
    private static getSubscriptionByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  subscription by id.
     */
    private static getSubscriptionByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the output of a subscription.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        subscription_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        duration: joi.number().required(),
        start_date: joi.number().required(),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        trial_duration: joi.number().allow(null),
        social_contribution_fee: joi.string().allow(null).allow(""),
        licence_billing_cycle: joi.string().valid(...Object.keys(IntervalCount)).required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk Subscriptions.
     */
    private static outputSubscriptionSchema: ObjectSchema = joi.object({
        data: joi.array().items(SubscriptionDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for get a subscription by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetSubscriptionByLocationIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.getSubscriptionByLocationIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a subscription by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetSubscriptionByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.getSubscriptionByIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a subscription by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateSubscriptionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.createSubscriptionRequestBodySchema);
    }

    /**
     * Validates the request body for delete subscription by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteSubscriptionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.deleteSubscriptionRequestBodySchema);
    }

    /**
     * Validates the request body for update a subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateSubscriptionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.updateSubscriptionRequestBodySchema);
    }

    /**
     * Validates the output of a subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, SubscriptionDataValidator.outputSubscriptionSchema);
    }
}
