import { Constants } from "@common/io/Constants";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { BillingDataValidator } from "@modules/payment-service/services/billing/validator/BillingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-service/services/subscription/validator/SubscriptionDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating company data using Joi schemas.
 */
export class CompanyDataValidator
{
    /**
     * Schema for validating the request body of creating a company.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        name: joi.string().max(255).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        stripe_subscription_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.createBillingRequestBodySchema.required()
    });

    /**
     * Schema for validating the request body of companies when onboarding a customer.
     *
     * @private
     */
    public static companyOnboardingSchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.onboardBillingSchema.required(),
        locations: joi.array().items(LocationDataValidator.locationOnboardingSchema).min(1).required(),
        subscription: SubscriptionDataValidator.subscriptionOnboardingSchema.required()
    });

    /**
     * Schema for validating the request body of companies when a customer is signing up.
     *
     * @private
     */
    public static companySignupSchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        locations: joi.array().items(LocationDataValidator.locationSignupSchema).min(1).required(),
        subscription: SubscriptionDataValidator.subscriptionSignupSchema.required()
    });

    /**
     * Schema for validating the request body of companies when self onboarding a customer.
     *
     * @private
     */
    public static companyOnboardingSelfSchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.selfOnboardBillingSchema.allow(Constants.NULL)
    });

    /**
     * Schema for validating the request body of deleting a company by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  company by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a company.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().uri().allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.updateBillingRequestBodySchema.allow(Constants.NULL),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of adding a payment method.
     */
    private static addPaymentMethodRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        stripe_customer_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        payment_method_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        payment_method_last_4: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of adding a payment method.
     */
    private static getByStripeIdRequestSchema: ObjectSchema = joi.object().keys({
        stripe_customer_id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the output of a company.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_customer_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).required(),
        stripe_subscription_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_last_4: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.outputSchema.allow(Constants.NULL),
        subscription: SubscriptionDataValidator.outputSchema.allow(Constants.NULL),
        company_metrics: CompanyMetricsDataValidator.outputSchema.allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a company attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_customer_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_account: joi.string().valid(...Object.values(StripeAccounts)).allow(Constants.NULL, Constants.EMPTY_STRING),
        stripe_subscription_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_last_4: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        payment_method_type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        website: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        nature_of_business: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        size: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        billing: BillingDataValidator.outputSchema.allow(Constants.NULL),
        subscription: SubscriptionDataValidator.outputSchema.allow(Constants.NULL),
        created_at: joi.number().allow(Constants.NULL),
        updated_at: joi.number().allow(Constants.NULL)
    });

    /**
     * Schema for validating the output of a bulk company.
     */
    private static outputCompanySchema: ObjectSchema = joi.object({
        data: joi.array().items(CompanyDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all company attributes.
     */
    private static outputCompanyAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(CompanyDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get company by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the request body for updating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the request params for updating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the input of adding a payment method.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateAddPaymentMethod(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.addPaymentMethodRequestBodySchema);
    }

    /**
     * Validates the input of fetching a company by stripe id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByStripeId(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.getByStripeIdRequestSchema);
    }

    /**
     * Validates the output of a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCompanySchema);
    }

    /**
     * Validates the output of the list of company attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCompanyAttributesSchema);
    }

    /**
     * Validates the output of company attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputAttributesSchema);
    }
}
