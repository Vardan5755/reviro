import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { PaymentMethods } from "../../io/PaymentMethods";

/**
 * Class for validating payment data using joi schemas.
 */
export class PaymentDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createStripeCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: joi.object({
            email: joi.string().email().required(),
            mobile_number: joi.string().required(),
            first_name: joi.string().required(),
            last_name: joi.string().required()
        }).required(),
        shipping: joi.object({
            address: joi.object({
                city: joi.string().required(),
                postcode: joi.string().required(),
                country_code: joi.string().required()
            }).required()
        }).required(),
        company: joi.object({
            name: joi.string().required()
        }).required()
    });

    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().required(),
        company_id: joi.string().required(),
        currency: joi.string().required(),
        recurring: joi.object().keys({
            interval: joi.string().required(),
            interval_count: joi.number().required()
        }),
        phases: joi.array().items({
            trial: joi.string().required(),
            price_id: joi.string().required(),
            iterations: joi.number().required()
        }).required()
    });

    /**
     * Schema for validating the request body of creating a product.
     */
    private static createStripeProductRequestBodySchema: ObjectSchema = joi.object().keys({
        // TODO: Revisit later
        // name: joi.string().required(),
        location_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting a customer.
     */
    private static getStripeCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required()
    });
    /**
     * Schema for validating the request body of getting prices.
     */
    private static getStripePricesRequestBodySchema: ObjectSchema = joi.object().keys({
        licence_billing_cycle: joi.string().required()
    });

    /**
     * Schema for validating the request body of creating a payment method.
     */
    private static createPaymentMethodRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_id: joi.string().required(),
        card_data: {
            payment_method: joi.string().valid(...PaymentMethods).required(),
            token: joi.string().required()
        },
        company_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of canceling a customer.
     */
    private static cancelStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_subscription_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of webhook.
     */
    private static webhookRequestBodySchema: ObjectSchema = joi.object().keys({
        body: joi.object(),
        signature: joi.string().required()
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static customerOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        email: joi.string().email(),
        invoice_prefix: joi.string()
    });

    /**
     * Schema for validating the output of a product.
     */
    private static productOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number()
    });
    /**
     * Schema for validating the output of a price.
     */
    private static priceOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        object: joi.string().required(),
        active: joi.boolean().required(),
        type: joi.string().required(),
        recurring: joi.when("type", {
            is: "recurring",
            then: joi.object({
                interval: joi.string().valid("day", "month", "week", "year").required(),
                interval_count: joi.number().required()
            }),
            otherwise: joi.string().allow(null).allow("")
        })
    });

    /**
     * Schema for validating the output of a list of prices.
     */
    private static priceListOutputSchema: ArraySchema = joi.array().items(PaymentDataValidator.priceOutputSchema).default([]);

    /**
     * Schema for validating the output of a price.
     */
    private static priceOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        object: joi.string().required(),
        active: joi.boolean().required(),
        type: joi.string().valid("one_time", "recurring").required(),
        billing_scheme: joi.string().valid("per_unit", "tiered").required(),
        currency: joi.string().required(),
        unit_amount: joi.when("billing_scheme", {
            is: "per_unit",
            then: joi.number().required(),
            otherwise: joi.number().allow(null)
        }),
        recurring: joi.when("type", {
            is: "recurring",
            then: joi.object({
                interval: joi.string().valid("day", "month", "week", "year").required(),
                interval_count: joi.number().required()
            }),
            otherwise: joi.string().allow(null).allow("")
        })
    });

    /**
     * Schema for validating the output of a list of prices.
     */
    private static priceListOutputSchema: ArraySchema = joi.array().items(PaymentDataValidator.priceOutputSchema).default([]);

    /**
     * Schema for validating the output of a charge customer.
     */
    private static chargeCustomerOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        amount: joi.number(),
        currency: joi.string()
    });

    /**
     * Schema for validating the output of a cancel subscription.
     */
    private static subscriptionOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        plan: joi.object().keys({
            amount: joi.number()
        }),
        currency: joi.string()
    });

    public static subscriptionScheduleOutputSchema: ObjectSchema = joi.object({
        id: joi.string().required(),
        object: joi.string().required(),
        application: joi.string().allow(null),
        canceled_at: joi.number().allow(null),
        completed_at: joi.number().allow(null),
        created: joi.number().required(),
        current_phase: joi.string().allow(null),
        customer: joi.string().required(),
        default_settings: joi.object({
            application_fee_percent: joi.number().allow(null),
            automatic_tax: joi.object({
                enabled: joi.boolean().required(),
                liability: joi.string().allow(null)
            }).required(),
            billing_cycle_anchor: joi.string().required(),
            billing_thresholds: joi.object().allow(null),
            collection_method: joi.string().required(),
            default_payment_method: joi.string().allow(null),
            default_source: joi.string().allow(null),
            description: joi.string().allow(null),
            invoice_settings: joi.object({
                issuer: joi.object({
                    type: joi.string().required()
                }).required()
            }).required(),
            on_behalf_of: joi.string().allow(null),
            transfer_data: joi.object().allow(null)
        }).required(),
        end_behavior: joi.string().required(),
        livemode: joi.boolean().required(),
        metadata: joi.object().required(),
        phases: joi.array().items(joi.object({
            add_invoice_items: joi.array().items(joi.object()).required(),
            application_fee_percent: joi.number().allow(null),
            billing_cycle_anchor: joi.string().allow(null),
            billing_thresholds: joi.object().allow(null),
            collection_method: joi.string().allow(null),
            coupon: joi.string().allow(null),
            currency: joi.string().required(),
            default_payment_method: joi.string().allow(null),
            default_tax_rates: joi.array().items(joi.string()).required(),
            description: joi.string().allow(null),
            discounts: joi.array().items(joi.object()).allow(null),
            end_date: joi.number().required(),
            invoice_settings: joi.object().allow(null),
            items: joi.array().items(joi.object({
                billing_thresholds: joi.object().allow(null),
                discounts: joi.array().items(joi.object()).allow(null),
                metadata: joi.object().allow(null),
                plan: joi.string().required(),
                price: joi.string().required(),
                quantity: joi.number().required(),
                tax_rates: joi.array().items(joi.string()).allow(null)
            }).required()).required(),
            metadata: joi.object().allow(null),
            on_behalf_of: joi.string().allow(null),
            proration_behavior: joi.string().required(),
            start_date: joi.number().required(),
            transfer_data: joi.object().allow(null),
            trial_end: joi.number().allow(null)
        }).required()).required(),
        released_at: joi.number().allow(null),
        released_subscription: joi.string().allow(null),
        renewal_interval: joi.string().allow(null),
        status: joi.string().required(),
        subscription: joi.string().allow(null),
        test_clock: joi.string().allow(null)
    });

    /**
     * Validates the request body for creating a stripe customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeCustomerRequestBodySchema);
    }

    /**
     * Validates the request body for creating a stripe subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateSubscriptionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeSubscriptionRequestBodySchema);
    }

    /**
     * Validates the request body for create price.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateStripeProductRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeProductRequestBodySchema);
    }

    /**
     * Validates the request body for getting stripe customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetStripeCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getStripeCustomerRequestBodySchema);
    }

    /**
     * Validates the request body for getting stripe prices.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetPricesRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getStripePricesRequestBodySchema);
    }

    /**
     * Validates the request body for getting stripe customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreatePaymentMethodRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createPaymentMethodRequestBodySchema);
    }

    /**
     * Validates the request body for canceling a stripe subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCancelSubscriptionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.cancelStripeSubscriptionRequestBodySchema);
    }

    /**
     * Validates the request body for webhook.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateWebhookRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.webhookRequestBodySchema);
    }

    /**
     * Validates the output of a creation customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static customerOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.customerOutputSchema);
    }

    /**
     * Validates the output of a product.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static productOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.productOutputSchema);
    }

    /**
     * Validates the output of a price.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static priceOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.priceOutputSchema);
    }

    /**
     * Validates the output of list of prices.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static priceListOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.priceListOutputSchema);
    }

    /**
     * Validates the output of a charge customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static chargeCustomerOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.chargeCustomerOutputSchema);
    }

    /**
     * Validates the output of a subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static subscriptionOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.subscriptionOutputSchema);
    }

    /**
     * Validates the output of a subscription schedule.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static subscriptionScheduleOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.subscriptionScheduleOutputSchema);
    }
}
