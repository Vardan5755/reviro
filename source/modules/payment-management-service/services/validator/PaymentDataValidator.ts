import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

// TODO: Add the necessary schemas for validating payment data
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
        stripe_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of canceling a customer.
     */
    private static cancelStripeSubscriptionRequestBodySchema: ObjectSchema = joi.object().keys({
        stripe_subscription_id: joi.string().required()
    });

    /**
     * Schema for validating the output of a payment.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        // TODO: Revisit later
        id: joi.string(),
        object: joi.string(),
        created: joi.number(),
        email: joi.string().email(),
        invoice_prefix: joi.string()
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
     * Validates the output of a payment.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.outputSchema);
    }
}
