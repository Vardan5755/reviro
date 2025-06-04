import { Constants } from "@common/io/Constants";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import { JwtValidator } from "@modules/auth-service/authorization/verify/jwt/validator/JwtValidator";
import { CompanyDataValidator } from "@modules/company-service/services/company/validator/CompanyDataValidator";
import { OnboardingStatuses } from "@modules/user-service/services/io/ICustomer";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { BillingCycle } from "@modules/payment-service/services/io/ISubscription";
import { PasswordValidator } from "@modules/auth-service/controllers/validator/PasswordValidator";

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
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        customer_call_date: joi.number().allow(Constants.NULL),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)).default(OnboardingStatuses.CREATED),
        email: joi.string().email().required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        is_self_onboarded: joi.boolean().default(false)
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     *
     * @private
     */
    private static customerOnboardingSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        customer_call_date: joi.number().allow(Constants.NULL),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    }).or("phone_number", "landline_number");

    /**
     * Schema for validating the request body of onboarding a customer.
     *
     * @private
     */
    private static customerSignupSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_call_date: joi.number().allow(Constants.NULL),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().required(),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).default(StripeAccounts.REVIRO),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH)).allow(Constants.NULL, Constants.EMPTY_STRING),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of self onboarding a customer.
     *
     * @private
     */
    private static customerSelfOnboardingSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_client_secret: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        customer_call_date: joi.number().allow(Constants.NULL),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().required(),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()).allow(Constants.NULL).default([]),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of building self onboarding URL.
     *
     * @private
     */
    private static buildSelfOnboardingURLRequestBody: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_client_secret: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        customer_call_date: joi.number().allow(Constants.NULL),
        phone_number: joi.string().required(),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        esign_template_id: joi.string().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        business_goals: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        company_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        street: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        city: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        country: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        postcode: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        vat_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        stripe_customer_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        monthly_price_id: joi.string(),
        annual_price_id: joi.string(),
        one_off_price_id: joi.string().required(),
        location_count: joi.number().required(),
        duration: joi.number().required(),
        start_date: joi.string().required(),
        trial_duration: joi.number().allow(Constants.NULL),
        licence_fee: joi.number().required(),
        currency: joi.string().required(),
        price_id: joi.string().required(),
        social_contribution_fee: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).required(),
        period_1: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_1: joi.number(),
        period_2: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_2: joi.number(),
        period_3: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_3: joi.number(),
        period_4: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_4: joi.number(),
        period_5: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_5: joi.number(),
        period_6: joi.string().max(Constants.MAX_STRING_LENGTH),
        amount_6: joi.number()
    }).xor("monthly_price_id", "annual_price_id");

    /**
     * Schema for validating the request body of onboarding a customer.
     */
    private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: CustomerDataValidator.customerOnboardingSchema.required(),
        companies: joi.array().items(CompanyDataValidator.companyOnboardingSchema).min(1).required()
    });

    /**
     * Schema for validating the request body of customer signup.
     */
    private static signupCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: CustomerDataValidator.customerSignupSchema.required(),
        companies: joi.array().items(CompanyDataValidator.companySignupSchema).min(1).required()
    });

    /**
     * Schema for validating the request body of self onboarding a customer.
     */
    private static selfOnboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: CustomerDataValidator.customerSelfOnboardingSchema,
        companies: joi.array().items(CompanyDataValidator.companyOnboardingSelfSchema).min(1).required()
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
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  customer by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the output of onboarding URI.
     */
    private static outputOnboardingURISchema: ObjectSchema = joi.object().keys({
        self_onboarding_url: joi.string().required()
    });

    /**
     * Schema for validating the request body of getting a customer by Google ID.
     */
    private static getCustomerByGoogleIdRequestBodySchema: ObjectSchema = joi.object().keys({
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of updating a customer.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH),
        title: joi.string().max(Constants.MAX_STRING_LENGTH),
        landline_number: joi.string(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH)),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH),
        phone_number: joi.string(),
        customer_call_date: joi.number().allow(Constants.NULL),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        password: PasswordValidator.strongPasswordValidationSchema,
        is_self_onboarded: joi.boolean(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the output of a customer.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_short_id: joi.string().length(3).alphanum().required(),
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        phone_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_call_date: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        is_self_onboarded: joi.boolean(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        access_token: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)).allow(Constants.NULL),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        roles: JwtValidator.outputRolesSchema,
        groups: JwtValidator.outputGroupsSchema,
        companies: joi.array().items(CompanyDataValidator.outputAttributesSchema).allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_short_id: joi.string().length(3).alphanum().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_call_date: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)).allow(Constants.NULL, Constants.EMPTY_STRING),
        is_self_onboarded: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        access_token: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        must_change_password: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        landline_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).allow(Constants.NULL, Constants.EMPTY_STRING),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)).allow(Constants.NULL),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.boolean().allow(Constants.NULL),
        roles: JwtValidator.outputRolesSchema.allow(Constants.NULL),
        groups: JwtValidator.outputGroupsSchema.allow(Constants.NULL),
        companies: joi.array().items(CompanyDataValidator.outputAttributesSchema).allow(Constants.NULL),
        created_at: joi.number().allow(Constants.NULL),
        updated_at: joi.number().allow(Constants.NULL)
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
     * Validates the request body for customer signup.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSignupCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.signupCustomerRequestBodySchema);
    }

    /**
     * Validates the request body for self onboarding a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSelfOnboardCustomerRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.selfOnboardCustomerRequestBodySchema);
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
     * Validates the update request body for updating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the update request params for updating a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of onboarding URI.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateOnboardingURLOutput(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputOnboardingURISchema);
    }

    /**
     * Validates the request body for self onboarding a customer.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBuildSelfOnboardingURLRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.buildSelfOnboardingURLRequestBody);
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
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputCustomerAttributesSchema);
    }

    /**
     * Validates the output of single customer attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerDataValidator.outputAttributesSchema);
    }
}
