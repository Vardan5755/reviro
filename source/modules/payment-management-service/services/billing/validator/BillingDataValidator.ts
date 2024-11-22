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
    private static createBillingRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        address: joi.string().required(),
        street: joi.string().required(),
        city: joi.string().required(),
        country_code: joi.string().required(),
        postcode: joi.string().required(),
        vat_number: joi.string(),
        payment_method: joi.string().required(),
        tax_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of update billing.
     */
    private static updateBillingRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({ version: "uuidv4", separator: "-" }),
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }),
        address: joi.string(),
        street: joi.string(),
        city: joi.string(),
        country_code: joi.string(),
        postcode: joi.string(),
        vat_number: joi.string(),
        payment_method: joi.string(),
        tax_id: joi.string()
    });

    /**
     * Schema for validating the request body of get  billing by id.
     */
    private static getBillingByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  billing by id.
     */
    private static billingByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the output of a billing.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        billing_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        address: joi.string().required(),
        street: joi.string().required(),
        city: joi.string().required(),
        country_code: joi.string().required(),
        postcode: joi.string().required(),
        vat_number: joi.string(),
        payment_method: joi.string().required(),
        tax_id: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a billing.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        billing_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow("").allow(null),
        address: joi.string().allow("").allow(null),
        street: joi.string().allow("").allow(null),
        city: joi.string().allow("").allow(null),
        country_code: joi.string().allow("").allow(null),
        postcode: joi.string().allow("").allow(null),
        vat_number: joi.string().allow("").allow(null),
        payment_method: joi.string().allow("").allow(null),
        tax_id: joi.string().allow("").allow(null),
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
