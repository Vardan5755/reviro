import { Constants } from "@common/io/Constants";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import { BillingDataValidator } from "@modules/payment-service/services/billing/validator/BillingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-service/services/subscription/validator/SubscriptionDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, CustomHelpers, ObjectSchema, ValidationResult } from "joi";
import { BillingCycle } from "@modules/payment-service/services/io/ISubscription";
import {PortalTypes} from "@modules/payment-service/services/stripe/io/IStripe";

/**
 * Class for validating payment data using joi schemas.
 */
export class PaymentDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    public static createStripeCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().required(),
        phone: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        stripe_customer_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        billing: BillingDataValidator.outputSchema.allow(Constants.NULL)
    });

    /**
     * Schema for validating the request body of creating customers.
     */
    private static createStripeCustomersRequestBodySchema: ArraySchema = joi.array().items(PaymentDataValidator.createStripeCustomerRequestBodySchema).min(1).required();

    /**
     * Schema for validating the request body of creating a payment.
     */
    public static createPaymentSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        stripe_customer_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        phone: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        locationsCount: joi.number().required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            amount: joi.number().required()
        }).default([]),
        locations: joi.array().items(
            joi.object().keys({
                startup_box: joi.boolean().required()
            })
        ).min(1).required(),
        subscription: SubscriptionDataValidator.outputSchema.required(),
        billing: BillingDataValidator.outputSchema.required()
    });

    /**
     * Schema for validating the message body of incrementing subscription quantity.
     */
    public static incrementSubscriptionQuantitySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        increment_by: joi.number().required()
    });

    public static createCheckoutSessionSchema: ObjectSchema = joi.object().keys({
        name: joi.string().required(),
        stripe_customer_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        monthly_price_id: joi.string(),
        annual_price_id: joi.string(),
        one_off_price_id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        phone: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        periods: joi.array().items({
            period: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            price_id: joi.string().required()
        }).default([]),
        subscription: SubscriptionDataValidator.subscriptionCheckoutSessionSchema.required()
    }).xor("monthly_price_id", "annual_price_id");

    /**
     * Schema for validating the request body of creating a product.
     */
    private static createStripeProductRequestBodySchema: ObjectSchema = joi.object().keys({
        // TODO: Revisit later
        // name: joi.string().required(),
        location_id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required()
    });

    /**
     * Schema for validating the request body of getting a customer.
     */
    private static getStripeCustomerRequestParamsSchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required()
    });

    /**
     * Schema for validating the request query of getting invoices by stripe id.
     */
    private static getInvoicesByStripeIdRequestQuerySchema: ObjectSchema = joi.object().keys({
        page: joi.number().allow(Constants.NULL).default(1),
        limit: joi.number().allow(Constants.NULL).default(10),
        status: joi.string().valid("draft", "open", "paid", "uncollectible", "void").allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        should_filter: joi.boolean().default(true)
    });

    /**
     * Schema for validating the request params of getting invoices by stripe id.
     */
    private static getInvoicesByStripeIdRequestParamsSchema: ObjectSchema = joi.object().keys({
        stripe_customer_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting prices.
     */
    private static getStripePricesRequestBodySchema: ObjectSchema = joi.object().keys({
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
        product_id: joi.string().allow(Constants.NULL),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required()
    });

    /**
     * Schema for validating the request body of getting product prices.
     */
    private static getStripeProductPricesRequestBodySchema: ObjectSchema = joi.object().keys({
        product_id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).default(StripeAccounts.REVIRO)
    });

    /**
     * Schema for validating the request body of getting prices.
     */
    private static getStripePriceRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        stripe_account: joi.string().required()
    });

    /**
     * Schema for validating the request body of creating a payment method.
     */
    private static createPaymentMethodRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        return_url: joi.string().required(),
        portal_type: joi.string().valid(...Object.values(PortalTypes))
    });

    /**
     * Schema for validating the request body of canceling a customer.
     */
    private static cancelStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_subscription_id: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required()
    });

    /**
     * Schema for validating the request body of webhook.
     */
    private static webhookRequestBodySchema: ObjectSchema = joi.object().keys({
        body: joi.binary().required(),
        signature: joi.string().required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required()
    });

    /**
     * Schema for validating the request body of invoice.
     */
    private static invoiceRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required(),
        object: joi.string().required(),
        status: joi.string().valid("draft", "open", "paid", "uncollectible", "void").allow(Constants.NULL).required(),
        amount_due: joi.string().required(),
        amount_paid: joi.string().required(),
        amount_remaining: joi.string().required(),
        amount_shipping: joi.string().required(),
        currency: joi.string().required(),
        due_date: joi.number().allow(Constants.NULL).required(),
        default_payment_method: joi.custom((value: any, helpers: CustomHelpers): any =>
        {
            if (typeof value === "string")
            {
                return value;
            }

            if (typeof value === "object" && value !== null && "id" in value)
            {
                return value.id;
            }

            return helpers.error("any.invalid", { value });
        }).allow(Constants.NULL),
        customer_email: joi.string().email().allow(Constants.NULL).required(),
        customer_name: joi.string().allow(Constants.NULL).required(),
        customer_phone: joi.string().allow(Constants.NULL).required(),
        description: joi.string().allow(Constants.NULL).required(),
        invoice_pdf: joi.string().allow(Constants.NULL),
        "number": joi.string().allow(Constants.NULL),
        paid: joi.boolean().required(),
        created: joi.number().required()
    });

    /**
     * Schema for validating the request body of all invoices.
     */
    private static allInvoiceRequestBodySchema: ObjectSchema = joi.object().keys({
        data: joi.array().items(PaymentDataValidator.invoiceRequestBodySchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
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
        type: joi.string().valid("one_time", "recurring").required(),
        billing_scheme: joi.string().valid("per_unit", "tiered").required(),
        currency: joi.string().required(),
        unit_amount: joi.when("billing_scheme", {
            is: "per_unit",
            then: joi.number().required(),
            otherwise: joi.number().allow(Constants.NULL)
        }),
        internal_amount: joi.number(),
        recurring: joi.when("type", {
            is: "recurring",
            then: joi.object({
                interval: joi.string().valid("day", "month", "week", "year").required(),
                interval_count: joi.number().required()
            }),
            otherwise: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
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
        object: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        subscription: joi.string().allow(Constants.NULL)
    });

    /**
     * Schema for validating the output of a checkout session.
     */
    public static checkoutSessionOutputSchema: ObjectSchema = joi.object({
        client_secret: joi.string().required()
    });

    /**
     * Validates the request body for creating a stripe customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateCustomersRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeCustomersRequestBodySchema);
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
        return setupValidator(data, PaymentDataValidator.getStripeCustomerRequestParamsSchema);
    }

    /**
     * Validates the request params for getting invoices by stripe id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetInvoicesByStripeIdRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getInvoicesByStripeIdRequestParamsSchema);
    }

    /**
     * Validates the request query for getting invoices by stripe id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetInvoicesByStripeIdRequestQuery(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getInvoicesByStripeIdRequestQuerySchema);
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
     * Validates the request body for getting stripe product prices.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetProductPricesRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getStripeProductPricesRequestBodySchema);
    }

    /**
     * Validates the request body for getting stripe price.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetPriceRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.getStripePriceRequestBodySchema);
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
     * Validates the request body for invoice.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCheckoutSessionRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createCheckoutSessionSchema);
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
     * Validates the output of an invoice.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static invoiceOutputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.allInvoiceRequestBodySchema);
    }

    /**
     * Validates the output of the list of prices.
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

    /**
     * Validates the output of a checkout session.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static checkoutSessionOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.checkoutSessionOutputSchema);
    }
}
