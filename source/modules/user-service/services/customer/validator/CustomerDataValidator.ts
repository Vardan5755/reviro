import { Constants } from "@common/io/Constants";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import {
    JwtValidator
} from "@modules/auth-service/authorization/verify/jwt/validator/JwtValidator";
import {
    CompanyDataValidator
} from "@modules/company-service/services/company/validator/CompanyDataValidator";
import {
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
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
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(null).allow(""),
        phone_number: joi.string().required(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)).required(),
        email: joi.string().email().required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        landline_number: joi.string().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        self_onboarded: joi.boolean().allow(null)
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     *
     * @private
     */
    private static customerOnboardingSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(null).allow(""),
        phone_number: joi.string().required(),
        landline_number: joi.string().required(),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of self onboarding a customer.
     *
     * @private
     */
    private static customerSelfOnboardingSchema: ObjectSchema = joi.object().keys({
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(null).allow(""),
        phone_number: joi.string().required(),
        landline_number: joi.string().allow(null).allow(""),
        email: joi.string().email().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()).allow(null).default([]),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow("")
    });

    /**
     * Schema for validating the request body of onboarding a customer.
     */
    private static onboardCustomerRequestBodySchema: ObjectSchema = joi.object().keys({
        customer: CustomerDataValidator.customerOnboardingSchema,
        companies: joi.array().items(CompanyDataValidator.companyOnboardingSchema).min(1).required()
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
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        image: joi.string(),
        password: joi.string().max(Constants.MAX_STRING_LENGTH),
        self_onboarded: joi.boolean(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the output of a customer.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        phone_number: joi.string().required(),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)),
        self_onboarded: joi.boolean(),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(null).allow(""),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        email: joi.string().email().required(),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        landline_number: joi.string().required(),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).required()),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        roles: JwtValidator.outputRolesSchema,
        groups: JwtValidator.outputGroupsSchema,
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
        }).allow(null).allow(""),
        phone_number: joi.string().allow(null).allow(""),
        onboarding_status: joi.string().valid(...Object.values(OnboardingStatuses)).allow(null).allow(""),
        self_onboarded: joi.boolean().allow(null).allow(""),
        profile_picture: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        google_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        first_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        last_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        image: joi.string().allow(null).allow(""),
        must_change_password: joi.boolean().allow(null).allow(""),
        email: joi.string().email().allow(null).allow(""),
        gender: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        title: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        landline_number: joi.string().allow(null),
        source_of_client: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).allow(null).allow(""),
        responsible_sales_agent: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        business_goals: joi.array().items(joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow("")).allow(null),
        lead_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        status: joi.boolean().allow(null),
        roles: JwtValidator.outputRolesSchema.allow(null),
        groups: JwtValidator.outputGroupsSchema.allow(null),
        companies: joi.array().items(CompanyDataValidator.outputAttributesSchema).allow(null),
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
