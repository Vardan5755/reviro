import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating customer data using Joi schemas.
 */
export class CustomerDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        email: joi.string().email().required(),
        gender: joi.string().max(255).required(),
        landline_number: joi.number().required(),
        source_of_client: joi.string().max(255).required(),
        responsible_sales_agent: joi.string().max(255).required(),
        business_goals: joi.array().items(joi.string().max(255).required()),
        lead_id: joi.string().max(255).required(),
        is_active: joi.boolean().allow(null)
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     */
    private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: joi.object().keys({
            first_name: joi.string().max(255).required(),
            last_name: joi.string().max(255).required(),
            email: joi.string().email().required(),
            gender: joi.string().max(255).required(),
            landline_number: joi.number().required(),
            source_of_client: joi.string().max(255).required(),
            responsible_sales_agent: joi.string().max(255).required(),
            business_goals: joi.array().items(joi.string().max(255).required()),
            lead_id: joi.string().max(255).required()
        }).required(),
        companies: joi.array().items(joi.object().keys({
            name: joi.string().max(255).required(),
            image_url: joi.string().uri().allow(null).allow(""),
            website: joi.string().uri().max(255).allow(null).allow(""),
            nature_of_business: joi.string().max(255).allow(null).allow(""),
            size: joi.string().max(255).allow(null).allow(""),
            billing: joi.object().keys({
                address: joi.string().max(255).required(),
                street: joi.string().max(255).required(),
                city: joi.string().max(255).required(),
                country: joi.string().max(255).required(),
                country_code: joi.string().max(255).required(),
                postcode: joi.string().max(255).required(),
                vat_number: joi.string().max(255).allow(null).allow(""),
                payment_method: joi.string().max(255).required(),
                tax_id: joi.string().max(255).required()
            }).required(),
            locations: joi.array().items(joi.object().keys({
                google_id: joi.string().max(255).required(),
                image_url: joi.string().uri().allow(null).allow(""),
                name: joi.string().max(255).required(),
                address: joi.string().max(255).required(),
                slug: joi.string().max(255).required(),
                link: joi.string().max(255).required(),
                place: joi.string().max(255).required(),
                place_id: joi.string().max(255).required(),
                subscription: joi.object().keys({
                    duration: joi.string().max(255).required(),
                    start_date: joi.number().required(),
                    billing_start_date: joi.number().required(),
                    trial_duration: joi.number().allow(null),
                    licence_fee: joi.number().required(),
                    social_contribution_fee: joi.string().max(255).required(),
                    licence_billing_cycle: joi.string().max(255).required()
                }).required(),
                shipping: joi.object().keys({
                    same_as_billing: joi.boolean().allow(null),
                    street: joi.when("same_as_billing", {
                        is: true,
                        then: joi.string().max(255).allow(null).allow(""),
                        otherwise: joi.string().max(255).required()
                    }),
                    city: joi.when("same_as_billing", {
                        is: true,
                        then: joi.string().max(255).allow(null).allow(""),
                        otherwise: joi.string().max(255).required()
                    }),
                    country: joi.when("same_as_billing", {
                        is: true,
                        then: joi.string().max(255).allow(null).allow(""),
                        otherwise: joi.string().max(255).required()
                    }),
                    country_code: joi.when("same_as_billing", {
                        is: true,
                        then: joi.string().max(255).allow(null).allow(""),
                        otherwise: joi.string().max(255).required()
                    }),
                    postcode: joi.when("same_as_billing", {
                        is: true,
                        then: joi.string().max(255).allow(null).allow(""),
                        otherwise: joi.string().max(255).required()
                    })
                })
            })).required()
        })).required()
    });

    // TODO: Update schema for onboarding a customer.
    // private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
    //     customer: joi.object().keys({
    //         gender: joi.string().max(255).required(),
    //         first_name: joi.string().max(255).required(),
    //         last_name: joi.string().max(255).required(),
    //         phone_number: joi.number().required(),
    //         landline_number: joi.number().required(),
    //         email: joi.string().email().required(),
    //         source_of_client: joi.string().max(255).required(),
    //         responsible_sales_agent: joi.string().max(255).required(),
    //         business_goals: joi.array().items(joi.string().max(255).required()),
    //         lead_id: joi.string().max(255).required(),
    //         payment_method: joi.string().max(255).required()
    //     }), companies: joi.array().items(joi.object().keys({
    //         name: joi.string().max(255).required(),
    //         website: joi.string().uri().max(255).allow(null).allow(""),
    //         nature_of_business: joi.string().max(255).allow(null).allow(""),
    //         size: joi.string().max(255).allow(null).allow(""),
    //         billing: joi.object().keys({
    //             address: joi.string().max(255).required(),
    //             street: joi.string().max(255).required(),
    //             city: joi.string().max(255).required(),
    //             country: joi.string().max(255).required(),
    //             postcode: joi.string().max(255).required(),
    //             vat_number: joi.string().max(255).allow(null).allow(""),
    //             payment_method: joi.string().max(255).required()
    //         }),
    //         location: joi.object().keys({
    //             spots: joi.array().items(joi.object().keys({
    //                 google_id: joi.string().max(255).required(),
    //                 address: joi.string().max(255).required(),
    //                 slug: joi.string().max(255).required(),
    //                 link: joi.string().max(255).required(),
    //                 same_as_billing: joi.boolean(),
    //                 shipping: joi.object().keys({
    //                     shipping: joi.object().keys({
    //                         street: joi.when("same_as_billing", {
    //                             is: true,
    //                             then: joi.string().max(255).allow(null).allow(""),
    //                             otherwise: joi.string().max(255).required()
    //                         }),
    //                         city: joi.when("same_as_billing", {
    //                             is: true,
    //                             then: joi.string().max(255).allow(null).allow(""),
    //                             otherwise: joi.string().max(255).required()
    //                         }),
    //                         country: joi.when("same_as_billing", {
    //                             is: true,
    //                             then: joi.string().max(255).allow(null).allow(""),
    //                             otherwise: joi.string().max(255).required()
    //                         }),
    //                         country_code: joi.when("same_as_billing", {
    //                             is: true,
    //                             then: joi.string().max(255).allow(null).allow(""),
    //                             otherwise: joi.string().max(255).required()
    //                         }),
    //                         postcode: joi.when("same_as_billing", {
    //                             is: true,
    //                             then: joi.string().max(255).allow(null).allow(""),
    //                             otherwise: joi.string().max(255).required()
    //                         })
    //                     })
    //                 })
    //             })).required(),
    //             subscription: joi.object().keys({
    //                 duration: joi.string().max(255).required(),
    //                 start_date: joi.number().required(),
    //                 billing_start_date: joi.number().required(),
    //                 trial_duration: joi.number().allow(null),
    //                 licence_fee: joi.number().required(),
    //                 social_contribution_fee: joi.string().max(255).required(),
    //                 licence_billing_cycle: joi.string().max(255).required(),
    //                 marketing_materials: joi.string().max(255).required(),
    //                 period_1: joi.string().max(255).required(),
    //                 period_2: joi.string().max(255).required(),
    //                 period_3: joi.string().max(255).required(),
    //                 period_4: joi.string().max(255).required(),
    //                 period_5: joi.string().max(255).required(),
    //                 period_6: joi.string().max(255).required()
    //             })
    //         }).required()
    //     })).required()
    // });

    /**
     * Schema for validating the request body of getting a customer by email.
     */
    private static getCustomerByEmailRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the request body of deleting a customer by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  customer by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of getting a customer by Google ID.
     */
    private static getCustomerByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of updating a customer.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }),
        google_id: joi.string().max(255),
        first_name: joi.string().max(255),
        last_name: joi.string().max(255),
        password: joi.string().max(255),
        is_active: joi.boolean(),
        profile_picture: joi.string().max(255)
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        password: joi.string().max(255).required(),
        must_change_password: joi.boolean().required(),
        email: joi.string().email().required(),
        gender: joi.string().max(255).required(),
        landline_number: joi.number().required(),
        source_of_client: joi.string().max(255).required(),
        responsible_sales_agent: joi.string().max(255).required(),
        business_goals: joi.array().items(joi.string().max(255).required()),
        lead_id: joi.string().max(255).required(),
        status: joi.boolean().allow(null),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });
    /**
     * Schema for validating the output of a customer.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        first_name: joi.string().max(255).allow(null).allow(""),
        last_name: joi.string().max(255).allow(null).allow(""),
        password: joi.string().max(255).allow(null).allow(""),
        must_change_password: joi.boolean().allow(null).allow(""),
        email: joi.string().email().allow(null).allow(""),
        gender: joi.string().max(255).allow(null).allow(""),
        landline_number: joi.number().allow(null),
        source_of_client: joi.string().max(255).allow(null).allow(""),
        responsible_sales_agent: joi.string().max(255).allow(null).allow(""),
        business_goals: joi.string().max(255).allow(null).allow(""),
        lead_id: joi.string().max(255).allow(null).allow(""),
        status: joi.boolean().allow(null),
        created_at: joi.number().allow(null),
        updated_at: joi.number().allow(null)
    });

    /**
     * Schema for validating the output of a bulk customer.
     */
    private static outputCustomerSchema: ArraySchema = joi.array().items(CustomerDataValidator.outputSchema);

    /**
     * Schema for validating the output of all customer attributes.
     */
    private static outputCustomerAttributesSchema: ArraySchema = joi.array().items(CustomerDataValidator.outputAttributesSchema);

    /**
     * Validates the request body for creating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.createRequestBodySchema);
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
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get customer by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the request body for getting a customer with Google id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchCustomerByGoogleIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.getCustomerByGoogleIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.updateRequestBodySchema);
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

    /**
     * Validates the output of list of customer attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputCustomerAttributesSchema);
    }
}
