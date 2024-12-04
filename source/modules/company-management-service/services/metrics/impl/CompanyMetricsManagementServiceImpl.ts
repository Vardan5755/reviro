import { ValidationTypes } from "@common/io/ResponseTypes";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import CustomerMetrics from "@config/db/models/CustomerMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IChartData,
    ICompanyMetrics,
    ICustomerMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    CompanyMetricsManagementService
} from "@modules/company-management-service/services/metrics/CompanyMetricsManagementService";
import {
    CompanyMetricsDataValidator
} from "@modules/company-management-service/services/metrics/validator/CompanyMetricsDataValidator";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing companies.
 */
export class CompanyMetricsManagementServiceImpl implements CompanyMetricsManagementService
{
    /**
     * Singleton instance of CompanyMetricsManagementService.
     * @private
     */
    private static instance: CompanyMetricsManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyMetricsManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyMetricsManagementService.
     *
     * @returns The singleton instance of CompanyMetricsManagementService.
     */
    public static getInstance(): CompanyMetricsManagementService
    {
        if (!CompanyMetricsManagementServiceImpl.instance)
        {
            CompanyMetricsManagementServiceImpl.instance = new CompanyMetricsManagementServiceImpl(Enforce);
        }

        return CompanyMetricsManagementServiceImpl.instance;
    }

    /**
     * Creates a new company metrics.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company creation fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let companyMetrics: CompanyMetrics;

        try
        {
            companyMetrics = await CompanyMetrics.create({ ...validation.value }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company metrics with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompanyMetrics> this.validateOutput(companyMetrics.dataValues);
    };

    /**
     * Updates a company metrics.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The updated company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update fails.
     */
    public async update(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedCompanyMetrics: CompanyMetrics;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedCompanyMetrics]
            ] = await CompanyMetrics.update(updatedValues, {
                where: { company_id: id },
                returning: true,
                individualHooks: true,
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company metrics with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedCompanyMetrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company metrics with company ID ${id} not found.`);
        }

        return <ICompanyMetrics> this.validateOutput(updatedCompanyMetrics.dataValues);
    }

    /**
     * Gets a company by ID.
     *
     * @param body - The request body containing company ID.
     * @param options - The options for the query.
     * @returns The company with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { company_id } = validation.value;

        let companyMetrics: CompanyMetrics;

        try
        {
            companyMetrics = await CompanyMetrics.findOne({ where: { company_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get company metrics by company id with error:  ${error.message}`);
        }

        if (!companyMetrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find company metrics with company id ${company_id} `);
        }

        return <ICompanyMetrics> this.validateOutput(companyMetrics.dataValues);
    };

    /**
     * Fetches the company metrics with filters.
     *
     * @param params - The request parameters.
     * @param options - The options for the query.
     * @returns The company metrics.
     * @throws ValidationError if validation fails.
     * @throws ServerError if metrics retrieval fails.
     */
    public async fetchWithFilters(params: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilter(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { id, days } = validation.value;

        const isDaysFilterExists: boolean = !!days;

        try
        {
            const currentTime: number = Date.now();
            const cutoffTime: number = isDaysFilterExists ? currentTime - Number(days) * 24 * 60 * 60 * 1000 : undefined;

            const metric: CompanyMetrics = await CompanyMetrics.findOne({ where: { company_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ICompanyMetrics = metric.toJSON<ICompanyMetrics>();
            const filteredChartData: IChartData[] = isDaysFilterExists ? (metricsData.chart_data || []).filter((data: IChartData): boolean => data.timestamp >= cutoffTime) : metricsData.chart_data;
            metricsData.chart_data = isDaysFilterExists ? this.fillMissingDays(filteredChartData, cutoffTime, days) : filteredChartData;

            return <ICompanyMetrics> this.validateOutput(metricsData);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error fetching metrics ${error.message}`);
        }
    }

    /**
     * Fetches the customer metrics with filters.
     *
     * @param params - The request parameters.
     * @param options - The options for the query.
     * @returns The customer metrics.
     * @throws ValidationError if validation fails.
     * @throws ServerError if metrics retrieval fails.
     */
    public async fetchCustomerMetrics(params: {}, options: FindOptions = {}): Promise<ICustomerMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateCustomerMetricsRequestBody(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { id, days } = validation.value;

        const isDaysFilterExists: boolean = !!days;

        try
        {
            const currentTime: number = Date.now();
            const cutoffTime: number = isDaysFilterExists ? currentTime - Number(days) * 24 * 60 * 60 * 1000 : undefined;

            const metric: CustomerMetrics = await CustomerMetrics.findOne({ where: { customer_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ICustomerMetrics = metric.toJSON<ICustomerMetrics>();
            const filteredChartData: IChartData[] = isDaysFilterExists ? (metricsData.chart_data || []).filter((data: IChartData): boolean => data.timestamp >= cutoffTime) : metricsData.chart_data;
            metricsData.chart_data = isDaysFilterExists ? this.fillMissingDays(filteredChartData, cutoffTime, days) : filteredChartData;

            return <ICustomerMetrics> this.validateOutput(metricsData, ValidationTypes.CUSTOMER_METRICS_SINGLE);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error fetching metrics ${error.message}`);
        }
    }

    /**
     * Fills missing days in the `chart_data` with zeroed values.
     * @param chartData - The chart data.
     * @param cutoffTime - The cutoff time.
     * @param days - The number of days to fill.
     * @private
     */
    private fillMissingDays(chartData: IChartData[], cutoffTime: number, days: number): any[]
    {
        const dayInMs: number = 24 * 60 * 60 * 1000;
        const filledData: IChartData[] = [];
        const timestamps = chartData.map(
            (data: IChartData) => ({
                ...data,
                day: Math.floor(data.timestamp / dayInMs)
            }));

        for (let i = 0; i < days; i++)
        {
            const dayTimestamp: number = cutoffTime + i * dayInMs;

            const existingData = timestamps.find(
                data => Math.floor(data.timestamp / dayInMs) === Math.floor(dayTimestamp / dayInMs)
            );

            let dayData: IChartData = {
                timestamp: dayTimestamp,
                good: 0,
                bad: 0
            };

            if (existingData)
            {
                dayData = {
                    timestamp: existingData.timestamp,
                    good: existingData.good,
                    bad: existingData.bad
                };
            }

            filledData.push(dayData);
        }

        return filledData;
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param company - The company to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(company: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ICompanyMetrics | ICompanyMetrics[] | IPaginatedResult<ICompanyMetrics>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CompanyMetricsDataValidator.outputValidate,
            [ValidationTypes.CUSTOMER_METRICS_SINGLE]: CompanyMetricsDataValidator.outputCustomerMetricsValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](company);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
