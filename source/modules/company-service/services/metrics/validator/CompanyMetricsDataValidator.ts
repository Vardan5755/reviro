import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating company data using Joi schemas.
 */
export class CompanyMetricsDataValidator
{
    /**
     * Schema for validating the request body of creating a company metrics.
     *
     * @private
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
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
     * Schema for validating the output of a company metrics.
     *
     * @private
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        company_metrics_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        total_reviews: joi.number(),
        total_good: joi.number(),
        total_bad: joi.number(),
        total_trees: joi.number(),
        total_subscription_amount: joi.number(),
        chart_data: joi.array().items(joi.object().keys({
            timestamp: joi.number(),
            good: joi.number(),
            bad: joi.number()
        })),
        rating: joi.number(),
        created_at: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the output of a customer metrics.
     *
     * @private
     */
    public static outputCustomerMetricsSchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        total_reviews: joi.number(),
        total_good: joi.number(),
        total_bad: joi.number(),
        total_trees: joi.number(),
        total_subscription_amount: joi.number(),
        chart_data: joi.array().items(joi.object().keys({
            timestamp: joi.number(),
            good: joi.number(),
            bad: joi.number()
        })),
        rating: joi.number(),
        created_at: joi.number(),
        updated_at: joi.number()
    });

    /**
     * Schema for validating the company metrics update body.
     *
     * @private
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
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
     * Schema for validating the request body of get company metrics by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get location metrics by id.
     * @private
     */
    private static fetchCompanyMetricsWithFilterSchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get location metrics by id.
     * @private
     */
    private static fetchCompanyMetricsWithFilterQuerySchema: ObjectSchema = joi.object().keys({
        start_date: joi.number().allow(Constants.NULL),
        end_date: joi.number().allow(Constants.NULL)
    });

    /**
     * Schema for validating the request params of get customer metrics by id.
     * @private
     */
    private static fetchByCustomerIdRequestParamsSchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request query of get customer metrics by id.
     * @private
     */
    private static fetchByCustomerIdRequestQuerySchema: ObjectSchema = joi.object().keys({
        start_date: joi.number().allow(Constants.NULL),
        end_date: joi.number().allow(Constants.NULL)
    });

    /**
     * Validates the request body for creating a company metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output of a company metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the input of get customer by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the request params of get location metrics by id and filter.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCustomerMetricsRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.fetchByCustomerIdRequestParamsSchema);
    }

    /**
     * Validates the request query of get location metrics by id and filter.
     * @param data
     * @returns The validation result.
     */
    public static validateCustomerMetricsRequestQuery(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.fetchByCustomerIdRequestQuerySchema);
    }

    /**
     * Validates the output of a company metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.outputSchema);
    }

    /**
     * Validates the output of a customer metrics.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputCustomerMetricsValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.outputCustomerMetricsSchema);
    }

    /**
     * Validates the input of get location metrics by id and filter.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchCompanyMetricsWithFilterParams(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.fetchCompanyMetricsWithFilterSchema);
    }

    public static validateFetchCompanyMetricsWithFilterQuery(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyMetricsDataValidator.fetchCompanyMetricsWithFilterQuerySchema);
    }
}
