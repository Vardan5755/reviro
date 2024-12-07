import { Constants } from "@common/io/Constants";
import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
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
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        street: joi.string().required(),
        city: joi.string().required(),
        country: joi.string().required(),
        postcode: joi.string().required(),
        vat_number: joi.string().allow("").allow(null)
    });

    /**
     * Schema for validating the request body of onboarding billing.
     */
    public static onboardBillingSchema: ObjectSchema = joi.object().keys({
        street: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        city: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        country: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        postcode: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        vat_number: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow("")
    }).required();

    /**
     * Schema for validating the request body of update billing.
     */
    private static updateBillingRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        street: joi.string(),
        city: joi.string(),
        country: joi.string(),
        postcode: joi.string(),
        vat_number: joi.string()
    });

    /**
     * Schema for validating the request body of get  billing by id.
     */
    private static getBillingByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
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
        street: joi.string().required(),
        city: joi.string().required(),
        country: joi.string().required(),
        postcode: joi.string().required(),
        vat_number: joi.string().allow("").allow(null),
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
        }).allow("").allow(null),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow("").allow(null),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow("").allow(null),
        street: joi.string().allow("").allow(null),
        city: joi.string().allow("").allow(null),
        country: joi.string().allow("").allow(null),
        postcode: joi.string().allow("").allow(null),
        vat_number: joi.string().allow("").allow(null),
        created_at: joi.number().allow(null),
        updated_at: joi.number().allow(null)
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
     * Validates the request body for get a billing by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetBillingByLocationIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.getBillingByLocationIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a billing by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetBillingByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.billingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a billing by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateBillingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.createBillingRequestBodySchema);
    }

    /**
     * Validates the request body for delete billing by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteBillingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.billingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for update a billing.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateBillingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.updateBillingRequestBodySchema);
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
     * Validates the output of list of billing.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.outputBillingSchema);
    }

    /**
     * Validates the output of list of billing with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, BillingDataValidator.outputBillingAttributesSchema);
    }
}
