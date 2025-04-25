import { Constants } from "@common/io/Constants";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { BillingCycle } from "../../io/ISubscription";
import { SupportedCurrency } from "@common/io/enum/Currency";

/**
 * Class for validating subscription data using Joi schemas.
 */
export class SubscriptionDataValidator
{
    /**
     * Schema for validating the request body of create subscription.
     */
    public static createSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        duration: joi.number().required(),
        start_date: joi.number().required(),
        trial_duration: joi.number().allow(Constants.NULL),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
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
        trial_duration: joi.number().allow(Constants.NULL),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            amount: joi.number().required()
        }).default([])
    });

    /**
     * Schema for validating the request body of subscription when a customer signs up.
     *
     * @private
     */
    public static subscriptionSignupSchema: ObjectSchema = joi.object().keys({
        start_date: joi.number().default(Date.now),
        trial_duration: joi.number().allow(Constants.NULL),
        licence_fee: joi.number().allow(Constants.NULL),
        currency: joi.string().default(SupportedCurrency.EUR),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().default(Constants.DEFAULTS.SOCIAL_CONTRIBUTION_FEE),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required()
    });

    /**
     * Schema for validating the request body of subscription when creating checkout session
     *
     * @private
     */
    public static subscriptionCheckoutSessionSchema: ObjectSchema = joi.object().keys({
        duration: joi.number().required(),
        start_date: joi.number().required(),
        trial_duration: joi.number().allow(Constants.NULL),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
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
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        trial_duration: joi.number(),
        duration: joi.number(),
        start_date: joi.number(),
        licence_fee: joi.number(),
        currency: joi.string(),
        price_id: joi.string(),
        social_contribution_fee: joi.string(),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle))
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
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        duration: joi.number().allow(Constants.NULL),
        start_date: joi.number().required(),
        licence_fee: joi.number().allow(Constants.NULL),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        trial_duration: joi.number().allow(Constants.NULL),
        social_contribution_fee: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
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
