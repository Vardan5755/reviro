import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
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
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        password: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        profile_picture: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().required(),
            otherwise: joi.string()
        }),
        google_id: joi.string(),
        gender: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        landing_number: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        source_of_client: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        responsible_sales_agent: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        business_goals: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        lead_id: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string(),
            otherwise: joi.string().required()
        }),
        status: joi.string().allow("").allow(null)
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
        profile_picture: joi.string()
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
        google_id: joi.string().allow("").allow(null),
        gender: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        landing_number: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        source_of_client: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        responsible_sales_agent: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        business_goals: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        lead_id: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        password: joi.when("google_id", {
            is: joi.exist(),
            then: joi.string().allow("").allow(null),
            otherwise: joi.string().required()
        }),
        status: joi.string().allow("").allow(null),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk customer.
     */
    private static outputCustomerSchema: ArraySchema = joi.array().items(CustomerDataValidator.outputSchema);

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
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.deleteCustomerRequestBodySchema);
    }

    /**
     * Validates the output after get customer by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCustomerByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.getCustomerByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.updateCustomerRequestBodySchema);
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

    /**
     * Validates the output of list of customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputCustomerSchema);
    }
}
