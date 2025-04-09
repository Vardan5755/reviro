import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating template data using joi schemas.
 */
export class TemplateDataValidator
{
    /**
     * Schema for validating the request body of creating a location.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        generated_template_id: joi.string().required(),
        location_id: joi.string().required(),
        template_id: joi.string().required(),
        qr_code: joi.string().required(),
        generated_path: joi.string().required(),
        created_at: joi.number().integer().min(0).required(),
        updated_at: joi.number().integer().min(0).required()
    });

    /**
     * Schema for validating the output of a template default.
     * @private
     */
    private static outputTemplateDefaultSchema: ObjectSchema = joi.object().keys({
        template_id: joi.string().uuid().required(),
        name: joi.string().required(),
        platform: joi.string().required(),
        material_type: joi.string().required(),
        file_path: joi.string().allow(Constants.NULL),
        default_x: joi.number().required(),
        default_y: joi.number().required(),
        default_width: joi.number().required(),
        default_height: joi.number().required(),
        export_format: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a generated template.
     * @private
     */
    private static outputGeneratedTemplateSchema: ArraySchema = joi.array().items({
        generated_template_id: joi.string().required(),
        location_id: joi.string().required(),
        template_id: joi.string().required(),
        qr_code: joi.string().required(),
        generated_path: joi.string().required(),
        created_at: joi.number().integer().required(),
        updated_at: joi.number().integer().required(),
        template: TemplateDataValidator.outputTemplateDefaultSchema.allow(Constants.NULL)
    });

    /**
     * Schema for validating the request body of fetching a template by location id.
     * @private
     */
    private static fetchByLocationIdRequestParamsSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().required()
    });

    /**
     * Schema for validating the request query of fetching a template by location id.
     * @private
     */
    private static fetchByLocationIdRequestQuerySchema: ObjectSchema = joi.object().keys({
        locale: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of fetching a template by location id.
     * @private
     */
    public static fetchByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        x: joi.number().allow(Constants.NULL),
        y: joi.number().allow(Constants.NULL),
        width: joi.number().allow(Constants.NULL),
        height: joi.number().allow(Constants.NULL)
    });

    /**
     * Validate output data for a template.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, TemplateDataValidator.outputSchema);
    }

    /**
     * Validate output data for a generated template.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static generatedTemplateOutputValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, TemplateDataValidator.outputGeneratedTemplateSchema);
    }

    /**
     * Validates the request params for fetching a template by location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByLocationIdRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, TemplateDataValidator.fetchByLocationIdRequestParamsSchema);
    }

    /**
     * Validates the request query for fetching a template by location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByLocationIdRequestQuery(data: {}): ValidationResult
    {
        return setupValidator(data, TemplateDataValidator.fetchByLocationIdRequestQuerySchema);
    }

    /**
     * Validates the request body for fetching a template by location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByLocationIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, TemplateDataValidator.fetchByLocationIdRequestBodySchema);
    }
}
