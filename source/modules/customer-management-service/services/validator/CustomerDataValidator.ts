import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating customer data using Joi schemas.
 */
export class CustomerDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        password: joi.string().required(),
        status: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting a customer by email.
     */
    private static getCustomerByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting a customer by Google ID.
     */
    private static getCustomerByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().required()
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        user_id: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        password: joi.string().required(),
        status: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Validates the request body for creating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.createCustomerRequestBodySchema);
    }

    /**
     * Validates the request body for getting a customer with email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.getCustomerByEmailRequestBodySchema);
    }

    /**
     * Validates the request body for getting a customer with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.getCustomerByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output of a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputSchema);
    }
}
