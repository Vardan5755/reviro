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
        password: joi.string().allow("").allow(null),
        must_change_password: joi.boolean().required(),
        gender: joi.string().required(),
        landing_number: joi.number().required(),
        source_of_client: joi.string().required(),
        responsible_sales_agent: joi.string().required(),
        business_goals: joi.string().required(),
        lead_id: joi.string().required(),
        is_active: joi.boolean().allow(null)
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     */
    private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        email: joi.string().email().required(),
        gender: joi.string().required(),
        landing_number: joi.number().required(),
        source_of_client: joi.string().required(),
        responsible_sales_agent: joi.string().required(),
        business_goals: joi.string().required(),
        lead_id: joi.string().required(),
        companies: joi.array().items(joi.object().keys({
            company_id: joi.string().required(),
            customer_id: joi.string().required(),
            name: joi.string().required(),
            website: joi.string().required(),
            nature_of_business: joi.string().required()
        })).required(),
        locations: joi.array().items(joi.object().keys({
            customer_id: joi.string().required(),
            company_id: joi.string().required(),
            google_id: joi.string().required(),
            name: joi.string().required(),
            address: joi.string().required(),
            state: joi.string().required(),
            slug: joi.string().required(),
            link: joi.string().required(),
            place: joi.string().required()
        })).required(),
        billings: joi.array().items(joi.object().keys({
            customer_id: joi.string().required(),
            company_id: joi.string().required(),
            billing_address: joi.string().required(),
            billing_street: joi.string().required(),
            billing_city: joi.string().required(),
            billing_country: joi.string().required(),
            billing_postal_code: joi.string().required(),
            vat_number: joi.string().required(),
            payment_method: joi.string().required(),
            tax_id: joi.string().required()
        })).required(),
        subscriptions: joi.array().items(joi.object().keys({
            customer_id: joi.string().required(),
            company_id: joi.string().required(),
            subscription_duration: joi.string().required(),
            subscription_start_date: joi.number().required(),
            subscription_billing_start_date: joi.number().required(),
            licence_fee: joi.string().required(),
            social_contribution_fee: joi.string().required(),
            licence_billing_cycle: joi.string().required()
        })).required()
    });

    /**
     * Schema for validating the request body of getting a customer by email.
     */
    private static getCustomerByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the request body of deleting a customer by id.
     */
    private static deleteCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  customer by id.
     */
    private static getCustomerByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of updating a customer.
     */
    private static updateCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ separator: "-" }),
        google_id: joi.string(),
        first_name: joi.string(),
        last_name: joi.string(),
        email: joi.string().email(),
        password: joi.string(),
        is_active: joi.boolean(),
        profile_picture: joi.string()
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({ separator: "-" }).required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        password: joi.string().required(),
        must_change_password: joi.boolean().required(),
        email: joi.string().email().required(),
        gender: joi.string().required(),
        landing_number: joi.number().required(),
        source_of_client: joi.string().required(),
        responsible_sales_agent: joi.string().required(),
        business_goals: joi.string().required(),
        lead_id: joi.string().required(),
        status: joi.boolean().allow(null),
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
     * Validates the request body for creating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateOnboardCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.onboardCustomerRequestBodySchema);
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
