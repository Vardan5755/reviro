import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

// TODO: Add the necessary schemas for validating payment data
/**
 * Class for validating payment data using Joi schemas.
 */
export class PaymentDataValidator
{
    /**
     * Schema for validating the request body of creating a payment.
     */
    private static createPaymentRequestBodySchema: ObjectSchema = joi.object().keys({});

    /**
     * Schema for validating the output of a payment.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({});

    /**
     * Validates the request body for creating a payment.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreatePaymentRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PaymentDataValidator.createPaymentRequestBodySchema);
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