import { Constants } from "@common/io/Constants";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating billing data using Joi schemas.
 */
export class BillingDataValidator
{
    /**
     * Schema for validating the request body of create billing.
     */
    public static createBillingRequestBodySchema: ObjectSchema = joi.object().keys({
        street: joi.string().required(),
        city: joi.string().required(),
        country: joi.string().required(),
        postcode: joi.string().required(),
        vat_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of billing when onboarding a customer.
     */
    public static onboardBillingSchema: ObjectSchema = joi.object().keys({
        street: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        city: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        country: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        postcode: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        vat_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    }).required();

    /**
     * Schema for validating the request body of billing when self onboarding a customer.
     */
    public static selfOnboardBillingSchema: ObjectSchema = joi.object().keys({
        street: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        city: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        country: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        postcode: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default(""),
        vat_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING).default("")
    }).allow(Constants.NULL);

    /**
     * Schema for validating the request body of update billing.
     */
    public static updateBillingRequestBodySchema: ObjectSchema = joi.object().keys({
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        vat_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request params of get billing by id.
     */
    private static updateBillingRequestBodyParams: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  billing by id.
     */
    private static billingByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the output of a billing.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        billing_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        vat_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a billing.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        billing_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        vat_number: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL),
        updated_at: joi.number().allow(Constants.NULL)
    });

    /**
     * Schema for validating the output of a bulk Billings.
     */
    private static outputBillingSchema: ObjectSchema = joi.object({
        data: joi.array().items(BillingDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all billing attributes.
     */
    private static outputBillingAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(BillingDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for get a billing by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.billingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a billing by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.createBillingRequestBodySchema);
    }

    /**
     * Validates the request body for delete billing by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.billingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for update a billing.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.updateBillingRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.updateBillingRequestBodyParams);
    }

    /**
     * Validates the output of a billing.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.outputSchema);
    }

    /**
     * Validates the output of a list of billing.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.outputBillingSchema);
    }

    /**
     * Validates the output of a list of billing with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.outputBillingAttributesSchema);
    }
}
