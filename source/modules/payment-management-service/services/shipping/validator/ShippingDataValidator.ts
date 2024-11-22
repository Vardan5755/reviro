import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating shipping data using joi schemas.
 */
export class ShippingDataValidator
{
    /**
     * Schema for validating the request body of create shipping.
     */
    private static createShippingRequestBodySchema: ObjectSchema = joi.object({
        shipping_id: joi.string().required(),
        location_id: joi.string().required(),
        company_id: joi.string().required(),
        customer_id: joi.string().required(),
        street: joi.string().required(),
        city: joi.string().required(),
        country_code: joi.string().required(),
        postcode: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the request body of delete shipping.
     */
    private static deleteShippingRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of update shipping.
     */
    private static updateShippingRequestBodySchema: ObjectSchema = joi.object().keys({
        shipping_id: joi.string(),
        location_id: joi.string(),
        company_id: joi.string(),
        customer_id: joi.string(),
        street: joi.string(),
        city: joi.string(),
        country_code: joi.string(),
        postcode: joi.string(),
        created_at: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the request body of get  shipping by id.
     */
    private static getShippingByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  shipping by id.
     */
    private static getShippingByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the output of a shipping.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        shipping_id: joi.string().required(),
        location_id: joi.string().required(),
        company_id: joi.string().required(),
        customer_id: joi.string().required(),
        street: joi.string().required(),
        city: joi.string().required(),
        country_code: joi.string().required(),
        postcode: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk Shippings.
     */
    private static outputShippingSchema: ObjectSchema = joi.object({
        data: joi.array().items(ShippingDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for get a shipping by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetShippingByLocationIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.getShippingByLocationIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a shipping by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetShippingByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.getShippingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a shipping by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateShippingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.createShippingRequestBodySchema);
    }

    /**
     * Validates the request body for delete shipping by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteShippingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.deleteShippingRequestBodySchema);
    }

    /**
     * Validates the request body for update a shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateShippingRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.updateShippingRequestBodySchema);
    }

    /**
     * Validates the output of a shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.outputShippingSchema);
    }
}
