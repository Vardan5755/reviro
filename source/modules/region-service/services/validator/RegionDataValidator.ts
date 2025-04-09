import { Constants } from "@common/io/Constants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating region data using joi schemas.
 */
export class RegionDataValidator
{
    /**
     * Schema for validating the request body of creating a region.
     */

    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        iso: joi.string().required(),
        name: joi.string().required(),
        currency_code: joi.string().required(),
        currency_name: joi.string().required(),
        phone: joi.string().required()
    });

    /**
     * Schema for validating the request body of deleting a region by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get region by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a region.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of an region.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        region_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        iso: joi.string().required(),
        name: joi.string().required(),
        currency_code: joi.string().required(),
        currency_name: joi.string().required(),
        phone: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a region attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        region_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        iso: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        currency_code: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        currency_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        phone: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk region.
     */
    private static outputItemSchema: ObjectSchema = joi.object({
        data: joi.array().items(RegionDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all region attributes.
     */
    private static outputItemAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(RegionDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a region.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get a region by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating a region.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of an region.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.outputSchema);
    }

    /**
     * Validates the output of the list of region.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.outputItemSchema);
    }

    /**
     * Validates the output of the list of a region with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.outputItemAttributesSchema);
    }

    /**
     * Validates the output of a region single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RegionDataValidator.outputAttributesSchema);
    }
}
