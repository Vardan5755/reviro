import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

// TODO: // TODO: this is a placeholder for the actual implementation of the CompanyDataValidator
/**
 * Class for validating customer data using Joi schemas.
 */
export class CompanyDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        password: joi.string(),
        profile_picture: joi.string().required(),
        google_id: joi.string(),
        gender: joi.string().required(),
        landing_number: joi.number().required(),
        source_of_client: joi.string().required(),
        responsible_sales_agent: joi.string().required(),
        business_goals: joi.string().required(),
        lead_id: joi.string().required(),
        status: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting a customer by email.
     */
    private static getCustomerByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().required()
    });

    /**
     * Schema for validating the request body of deleting a customer by id.
     */
    private static deleteCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required()
    });

    /**
     * Schema for validating the request body of get  customer by id.
     */
    private static getCustomerByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required()
    });

    /**
     * Schema for validating the request body of updating a customer.
     */
    private static updateCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        google_id: joi.string(),
        first_name: joi.string(),
        last_name: joi.string(),
        email: joi.string(),
        password: joi.string(),
        status: joi.string(),
        profile_picture: joi.string(),
        createdAt: joi.string(),
        updatedAt: joi.string()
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
        customer_id: joi.string().required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        google_id: joi.string().required(),
        gender: joi.string().required(),
        landing_number: joi.number().required(),
        source_of_client: joi.string().required(),
        responsible_sales_agent: joi.string().required(),
        business_goals: joi.string().required(),
        lead_id: joi.string().required(),
        password: joi.string().allow("").allow(null),
        status: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk customer.
     */
    private static outputCustomerSchema: ArraySchema = joi.array().items(CompanyDataValidator.outputSchema);

    /**
     * Validates the request body for creating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.createCustomerRequestBodySchema);
    }

    /**
     * Validates the request body for getting a customer with email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.getCustomerByEmailRequestBodySchema);
    }

    /**
     * Validates the request body for getting a customer with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.getCustomerByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.deleteCustomerRequestBodySchema);
    }

    /**
     * Validates the output after get customer by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.getCustomerByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.updateCustomerRequestBodySchema);
    }

    /**
     * Validates the output of a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputDataValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCustomerSchema);
    }
}
