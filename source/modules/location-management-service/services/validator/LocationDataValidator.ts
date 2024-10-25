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
        company_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        address: joi.string().max(255).required(),
        slug: joi.string().max(255).required(),
        place_id: joi.string().max(255).required(),
        link: joi.string().max(255).required(),
        place: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of deleting a location by id.
     */
    private static deleteLocationRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  location by id.
     */
    private static getLocationByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get location specified attributes.
     */
    private static getSpecifiedAttributesRequestBodySchema = joi.array().items(
        joi.string().max(255).valid(
            "location_id",
            "place_id",
            "company_id",
            "address",
            "created_at",
            "updated_at",
            "slug",
            "link",
            "place"
        )
    );

    /**
     * Schema for validating the request body of updating a location.
     */
    private static updateLocationRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required(),
        address: joi.string().max(255),
        slug: joi.string().max(255),
        place_id: joi.string().max(255),
        link: joi.string().max(255),
        place: joi.string().max(255),
        // stripe_subscription_id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }),
        stripe_subscription_id: joi.string()
    });

    /**
     * Schema for validating the output of a location.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        company_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        address: joi.string().max(255).required(),
        slug: joi.string().max(255).required(),
        link: joi.string().max(255).required(),
        place: joi.string().max(255).required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a location.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).allow(null).allow(""),
        place_id: joi.string().max(255).allow(null).allow(""),
        company_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).allow(null).allow(""),
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).allow(null).allow(""),
        address: joi.string().max(255).allow(null).allow(""),
        slug: joi.string().max(255).allow(null).allow(""),
        link: joi.string().max(255).allow(null).allow(""),
        place: joi.string().max(255).allow(null).allow(""),
        created_at: joi.number().allow(null).allow(""),
        updated_at: joi.number().allow(null).allow("")
    });

    /**
     * Schema for validating the output of a bulk location.
     */
    private static outputLocationSchema: ArraySchema = joi.array().items(LocationDataValidator.outputSchema);

    /**
     * Schema for validating the output of all locations attributes.
     */
    private static outputLocationAttributesSchema: ArraySchema = joi.array().items(LocationDataValidator.outputAttributesSchema);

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
     * Validates the input of get location by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetLocationByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.getLocationByIdRequestBodySchema);
    }

    /**
     * Validates the input of get location specofied attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetLocationSpecifiedAttributesRequestBody(data: string[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.getSpecifiedAttributesRequestBodySchema);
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

    /**
     * Validates the output of list of location attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationAttributesSchema);
    }
}
