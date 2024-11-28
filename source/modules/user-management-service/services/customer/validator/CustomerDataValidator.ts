import {
    OnboardingStatuses
} from "@modules/user-management-service/services/io/ICustomer";
import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating customer data using joi schemas.
 */
export class CustomerDataValidator
{
    /**
     * Schema for validating the request body of creating a customer.
     *
     * @private
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        image: joi.binary().allow(null).allow(""),
        phone_number: joi.string().required(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        email: joi.string().email().required(),
        gender: joi.string().max(255).required(),
        landline_number: joi.string().required(),
        source_of_client: joi.string().max(255).required(),
        responsible_sales_agent: joi.string().max(255).required(),
        business_goals: joi.array().items(joi.string().max(255).required()),
        lead_id: joi.string().max(255).required(),
        is_active: joi.boolean().allow(null)
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     *
     * @private
     */
    private static customerOnboardingSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(255).required(),
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        image: joi.binary().allow(null).allow(""),
        phone_number: joi.string().required(),
        landline_number: joi.string().required(),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(255).required(),
        responsible_sales_agent: joi.string().max(255).required(),
        business_goals: joi.array().items(joi.string().max(255).required()),
        lead_id: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of locations when onboarding a customer.
     *
     * @private
     */
    private static locationOnboardingSchema: ObjectSchema = joi.object().keys({
        startup_box: joi.boolean(),
        image: joi.binary().allow(null).allow(""),
        place_id: joi.string().max(255).required(),
        address: joi.string().max(255).required(),
        slug: joi.string().max(255).required(),
        link: joi.string().max(255).allow(null).allow(""),
        same_as_billing: joi.boolean(),
        shipping: joi.when("same_as_billing", {
            is: true,
            then: joi.object({
                street: joi.string().allow(null).allow(""),
                city: joi.string().allow(null).allow(""),
                country: joi.string().allow(null).allow(""),
                postcode: joi.string().allow(null).allow("")
            }).default({}),
            otherwise: joi.when("startup_box", {
                is: false,
                then: joi.object({
                    street: joi.string().allow(null).allow(""),
                    city: joi.string().allow(null).allow(""),
                    country: joi.string().allow(null).allow(""),
                    postcode: joi.string().allow(null).allow("")
                }).default({}),
                otherwise: joi.object({
                    street: joi.string().max(255).required(),
                    city: joi.string().max(255).required(),
                    country: joi.string().max(255).required(),
                    postcode: joi.string().max(255).required()
                }).required()
            })
        })
    });

    /**
     * Schema for validating the request body of subscription when onboarding a customer.
     *
     * @private
     */
    private static subscriptionOnboardingSchema: ObjectSchema = joi.object().keys({
        duration: joi.string().max(255).required(),
        start_date: joi.number().required(),
        billing_start_date: joi.number().required(),
        trial_duration: joi.number().allow(null),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(null).allow(""),
        licence_billing_cycle: joi.string().max(255).required(),
        periods: joi.array().items({
            period: joi.string().max(255).required(),
            price_id: joi.string().required()
        }).default([])
    });

    /**
     * Schema for validating the request body of companies when onboarding a customer.
     *
     * @private
     */
    private static companyOnboardingSchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(255).required(),
        image: joi.binary().allow(null).allow(""),
        website: joi.string().uri().allow(null).allow(""),
        nature_of_business: joi.string().max(255).allow(null).allow(""),
        size: joi.string().max(255).allow(null).allow(""),
        billing: joi.object().keys({
            street: joi.string().max(255).required(),
            city: joi.string().max(255).required(),
            country: joi.string().max(255).required(),
            postcode: joi.string().max(255).required(),
            vat_number: joi.string().max(255).allow(null).allow("")
        }).required(),
        locations: joi.array().items(CustomerDataValidator.locationOnboardingSchema).min(1).required(),
        subscription: CustomerDataValidator.subscriptionOnboardingSchema.required()
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     */
    private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: CustomerDataValidator.customerOnboardingSchema,
        companies: joi.array().items(CustomerDataValidator.companyOnboardingSchema).min(1).required()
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
        gender: joi.string().max(255),
        landline_number: joi.string(),
        email: joi.string().email(),
        source_of_client: joi.string().max(255),
        responsible_sales_agent: joi.string().max(255),
        business_goals: joi.array().items(joi.string().max(255)),
        lead_id: joi.string().max(255),
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }),
        google_id: joi.string().max(255),
        first_name: joi.string().max(255),
        last_name: joi.string().max(255),
        phone_number: joi.string(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        image: joi.binary(),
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
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }),
        phone_number: joi.string().required(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        is_active: joi.boolean(),
        profile_picture: joi.string().max(255).allow(null).allow(""),
        google_id: joi.string().max(255).allow(null).allow(""),
        first_name: joi.string().max(255).required(),
        last_name: joi.string().max(255).required(),
        image: joi.binary().allow(null).allow(""),
        password: joi.string().max(255).allow(null).allow(""),
        email: joi.string().email().required(),
        gender: joi.string().max(255).required(),
        landline_number: joi.string().required(),
        source_of_client: joi.string().max(255).required(),
        responsible_sales_agent: joi.string().max(255).required(),
        business_goals: joi.array().items(joi.string().max(255).required()),
        lead_id: joi.string().max(255).required(),
        roles: joi.array().items(
            joi.object({
                role_id: joi.string(),
                name: joi.string(),
                permissions: joi.array().items(
                    joi.object({
                        permission_id: joi.string(),
                        name: joi.string(),
                        tag: joi.string()
                    })
                )
            })
        ),
        groups: joi.array().items(
            joi.object({
                group_id: joi.string(),
                name: joi.string(),
                roles: joi.array().items(
                    joi.object({
                        role_id: joi.string(),
                        name: joi.string(),
                        permissions: joi.array().items(
                            joi.object({
                                permission_id: joi.string(),
                                name: joi.string(),
                                tag: joi.string()
                            })
                        )
                    })
                )
            })),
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
        phone_number: joi.string().required(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        is_active: joi.boolean(),
        profile_picture: joi.string().max(255).allow(null).allow(""),
        google_id: joi.string().max(255),
        first_name: joi.string().max(255).allow(null).allow(""),
        last_name: joi.string().max(255).allow(null).allow(""),
        image: joi.binary().allow(null).allow(""),
        must_change_password: joi.boolean().allow(null).allow(""),
        email: joi.string().email().allow(null).allow(""),
        gender: joi.string().max(255).allow(null).allow(""),
        landline_number: joi.string().allow(null),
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
    private static outputCustomerSchema: ObjectSchema = joi.object({
        data: joi.array().items(CustomerDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all customer attributes.
     */
    private static outputCustomerAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(CustomerDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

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
    public static outputArrayValidate(data: {}): ValidationResult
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
