import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating location data using Joi schemas.
 */
export class LocationDataValidator
{
    /**
     * Schema for validating the request body of creating a location.
     */
    private static createLocationRequestBodySchema: ObjectSchema = joi.object().keys({
        address: joi.string().required(),
        company_id: joi.string().required()
    });

    /**
     * Schema for validating the request body of deleting a location by id.
     */
    private static deleteLocationRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required()
    });

    /**
     * Schema for validating the request body of get  location by id.
     */
    private static getLocationByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().required()
    });

    /**
     * Schema for validating the request body of updating a location.
     */
    private static updateLocationRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string(),
        address: joi.string()
    });

    /**
     * Schema for validating the output of a location.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().required(),
        company_id: joi.string().required(),
        address: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk location.
     */
    private static outputLocationSchema: ArraySchema = joi.array().items(LocationDataValidator.outputSchema);

    /**
     * Validates the request body for creating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateLocationRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.createLocationRequestBodySchema);
    }

    /**
     * Validates the output after delete by id location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteLocationRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.deleteLocationRequestBodySchema);
    }

    /**
     * Validates the output after get location by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetLocationByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.getLocationByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateLocationRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.updateLocationRequestBodySchema);
    }

    /**
     * Validates the output of a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationSchema);
    }
}
