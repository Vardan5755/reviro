import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating payment data using Joi schemas.
 */
export class PaymentDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createStripeCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required(),
        customer_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_id: joi.string().required(),
        location_id: joi.string().required(),
        amount: joi.number().required(),
        currency: joi.string().required(),
        recurring: {
            interval: joi.string().required(),
            interval_count: joi.number().required()
        }
    });

    /**
     * Schema for validating the request body chatging customer.
     */
    private static chargeCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_id: joi.string().required(),
        currency: joi.string().required(),
        amount: joi.number().required()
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
     * Schema for validating the request body of canceling a customer.
     */
    private static cancelStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_subscription_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of webhook.
     */
    private static webhookRequestBodySchema: ObjectSchema = joi.object().keys({
        secret: joi.string().required(),
        signature: joi.string().required()
    });

    /**
     * Schema for validating the output of a createion customer.
     */
    private static customerOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        email: joi.string().email(),
        invoice_prefix: joi.string()
    });

    /**
     * Schema for validating the output of a createion product.
     */
    private static productOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number()
    });

    /**
     * Schema for validating the output of a createion product.
     */
    private static createStripeSubscriptionOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        plan: {
            amount: joi.number()
        },
        currency: joi.string()
    });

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
        plan: {
            amount: joi.number()
        },
        currency: joi.string()
    });

    /**
     * Schema for validating the output of a get customer.
     */
    private static createStripeGetCustomerOutputSchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        object: joi.string(),
        created: joi.number()
    });

    /**
     * Schema for validating the output of a payment.
     */
    // private static outputSchema: ObjectSchema = joi.object().keys({
    //
    //     id: joi.string(),
    //     object: joi.string(),
    //     created: joi.number(),
    //     email: joi.string().email(),
    //     invoice_prefix: joi.string()
    // });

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
     * Validates the request body for charging customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateChargeCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.chargeCustomerRequestBodySchema);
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
     * Validates the output of a payment.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    // public static outputValidate(data: {}): ValidationResult
    // {
    //     return setupValidator(data, PaymentDataValidator.outputSchema);
    // }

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
     * Validates the output of a creation product.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static productOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.productOutputSchema);
    }

    /**
     * Validates the output of a creation subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static createStripeSubscriptionOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeSubscriptionOutputSchema);
    }

    /**
     * Validates the output of a creation charge customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static chargeCustomerOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.chargeCustomerOutputSchema);
    }

    /**
     * Validates the output of a creation cancel subscription.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static subscriptionOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.subscriptionOutputSchema);
    }

    /**
     * Validates the output of a get customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static createStripeGetCustomerOutputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createStripeGetCustomerOutputSchema);
    }
}
