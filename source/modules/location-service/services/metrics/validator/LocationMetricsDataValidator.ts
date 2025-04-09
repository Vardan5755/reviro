import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating location data using Joi schemas.
 */
export class LocationMetricsDataValidator
{
    /**
     * Schema for validating the request body of creating a location metrics.
     *
     * @private
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        total_reviews: joi.number(),
        total_good: joi.number(),
        total_bad: joi.number(),
        total_trees: joi.number(),
        rating: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the output of a location metrics.
     *
     * @private
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        total_reviews: joi.number(),
        total_good: joi.number(),
        total_bad: joi.number(),
        total_trees: joi.number(),
        rating: joi.number(),
        total_subscription_amount: joi.number(),
        chart_data: joi.array().items(joi.object().keys({
            timestamp: joi.number(),
            good: joi.number(),
            bad: joi.number()
        })),
        created_at: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the location metrics update body.
     *
     * @private
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        total_reviews: joi.number(),
        total_good: joi.number(),
        total_bad: joi.number(),
        total_trees: joi.number(),
        rating: joi.number(),
        total_subscription_amount: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the request body of get location metrics by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get location metrics by id.
     */
    private static fetchByCompanyIdRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        days: joi.number().allow(Constants.NULL)
    });

    /**
     * Schema for validating the request params of get location metrics by id.
     * @private
     */
    private static fetchLocationMetricsWithFilterSchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request query of get location metrics by id.
     * @private
     */
    private static fetchLocationMetricsWithFilterQuerySchema: ObjectSchema = joi.object().keys({
        start_date: joi.number().allow(Constants.NULL),
        end_date: joi.number().allow(Constants.NULL)
    });

    /**
     * Validates the request body for creating a location metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output of a location metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the input of get customer by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a location metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.outputSchema);
    }

    /**
     * Validates the input of get location metrics for company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchLocationMetricsForCompany(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.fetchByCompanyIdRequestBodySchema);
    }

    /**
     * Validates the input of get location metrics by id and filter.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchLocationMetricsWithFilterParams(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.fetchLocationMetricsWithFilterSchema);
    }

    public static validateFetchLocationMetricsWithFilterQuery(data: {}): ValidationResult
    {
        return setupValidator(data, LocationMetricsDataValidator.fetchLocationMetricsWithFilterQuerySchema);
    }
}
