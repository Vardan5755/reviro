import {
    CompanyMetricsDataValidator
} from "@modules/company-management-service/services/metrics/validator/CompanyMetricsDataValidator";
import {
    LocationDataValidator
} from "@modules/location-management-service/services/location/validator/LocationDataValidator";
import {
    BillingDataValidator
} from "@modules/payment-management-service/services/billing/validator/BillingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-management-service/services/subscription/validator/SubscriptionDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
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
            version: "uuidv4",
            separator: "-"
        }).required(),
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
        locations: joi.array().items(LocationDataValidator.locationOnboardingSchema).min(1).required(),
        subscription: SubscriptionDataValidator.subscriptionOnboardingSchema.required()
    });

    /**
     * Schema for validating the request body of companies when onboarding a customer.
     *
     * @private
     */
    public static companyOnboardingSchema: ObjectSchema = joi.object().keys({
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
        locations: joi.array().items(LocationDataValidator.locationOnboardingSchema).min(1).required(),
        subscription: SubscriptionDataValidator.subscriptionOnboardingSchema.required()
    });

    /**
     * Schema for validating the request body of deleting a company by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  company by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of updating a company.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        name: joi.string().max(255),
        website: joi.string().uri(),
        nature_of_business: joi.string().max(255),
        size: joi.string().max(255)
    });

    /**
     * Schema for validating the output of a company.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        stripe_id: joi.string().max(255).allow(null).allow(""),
        payment_method_id: joi.string().allow(null).allow(""),
        name: joi.string().max(255).required(),
        website: joi.string().max(255).allow(null).allow(""),
        nature_of_business: joi.string().max(255),
        size: joi.string().max(255).allow(null).allow(""),
        billing: BillingDataValidator.outputSchema,
        company_metrics: CompanyMetricsDataValidator.outputSchema.allow(null),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a company attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        stripe_id: joi.string().allow(null).allow(""),
        payment_method_id: joi.string().allow(null).allow(""),
        name: joi.string().max(255).allow(null).allow(""),
        website: joi.string().max(255).allow(null).allow(""),
        nature_of_business: joi.string().max(255).allow(null).allow(""),
        size: joi.string().max(255).allow(null).allow(""),
        billing: BillingDataValidator.outputSchema.allow(null),
        created_at: joi.number().allow(null),
        updated_at: joi.number().allow(null)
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
     * Validates the output  after updating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.updateRequestBodySchema);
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
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCompanySchema);
    }

    /**
     * Validates the output of list of company attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCompanyAttributesSchema);
    }
}
