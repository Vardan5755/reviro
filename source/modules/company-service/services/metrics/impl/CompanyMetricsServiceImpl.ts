import { IById, IMetricParams } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import CustomerMetrics from "@config/db/models/CustomerMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IChartData,
    ICompanyMetrics,
    ICustomerMetrics
} from "@modules/company-service/services/io/IMetrics";
import {
    CompanyMetricsService
} from "@modules/company-service/services/metrics/CompanyMetricsService";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing companies.
 */
export class CompanyMetricsServiceImpl implements CompanyMetricsService
{
    /**
     * Singleton instance of CompanyMetricsService.
     * @private
     */
    private static instance: CompanyMetricsService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyMetricsService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyMetricsService.
     *
     * @returns The singleton instance of CompanyMetricsService.
     */
    public static getInstance(): CompanyMetricsService
    {
        if (!CompanyMetricsServiceImpl.instance)
        {
            CompanyMetricsServiceImpl.instance = new CompanyMetricsServiceImpl(Enforce);
        }

        return CompanyMetricsServiceImpl.instance;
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
        let companyMetrics: CompanyMetrics;

        try
        {
            companyMetrics = await CompanyMetrics.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company metrics with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompanyMetrics> this.validateOutput(companyMetrics.toJSON<ICompanyMetrics>());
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
    public async update(body: Partial<ICompanyMetrics>, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const { id, ...updatedValues } = body;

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

        return <ICompanyMetrics> this.validateOutput(updatedCompanyMetrics.toJSON<ICompanyMetrics>());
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
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const { company_id } = body;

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

        return <ICompanyMetrics> this.validateOutput(companyMetrics.toJSON<ICompanyMetrics>());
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
    public async fetchWithFilters(params: Partial<IMetricParams>, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const { id, start_date, end_date } = params;

        const isDateRangeFilterExists: boolean = !!start_date && !!end_date;

        try
        {
            const metric: CompanyMetrics = await CompanyMetrics.findOne({ where: { company_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ICompanyMetrics = metric.toJSON<ICompanyMetrics>();

            let filteredChartData: IChartData[] = metricsData.chart_data || [];

            if (isDateRangeFilterExists)
            {
                filteredChartData = filteredChartData.filter(
                    (data: IChartData): boolean =>
                        data.timestamp >= start_date! &&
                        data.timestamp <= end_date!
                );

                filteredChartData = this.fillMissingDaysInRange(filteredChartData, start_date, end_date);
            }

            metricsData.chart_data = filteredChartData;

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
    public async fetchCustomerMetrics(params: Partial<IMetricParams>, options: FindOptions = {}): Promise<ICustomerMetrics>
    {
        const { id, start_date, end_date } = params;

        const isDateRangeFilterExists: boolean = !!start_date && !!end_date;

        try
        {
            const metric: CustomerMetrics = await CustomerMetrics.findOne({ where: { customer_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ICustomerMetrics = metric.toJSON<ICustomerMetrics>();

            let filteredChartData: IChartData[] = metricsData.chart_data || [];

            if (isDateRangeFilterExists)
            {
                filteredChartData = filteredChartData.filter(
                    (data: IChartData): boolean =>
                        data.timestamp >= start_date! &&
                        data.timestamp <= end_date!
                );

                filteredChartData = this.fillMissingDaysInRange(filteredChartData, start_date, end_date);
            }

            metricsData.chart_data = filteredChartData;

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
     * @param startDate - The start date.
     * @param endDate - The end date.
     * @private
     */
    private fillMissingDaysInRange(chartData: IChartData[], startDate: number, endDate: number): IChartData[]
    {
        const dayInMs: number = 24 * 60 * 60 * 1000;
        const filledData: IChartData[] = [];

        const timestamps = chartData.map(
            (data: IChartData) => ({
                ...data,
                day: Math.floor(data.timestamp / dayInMs)
            }));

        const totalDays: number = Math.floor((endDate - startDate) / dayInMs) + 1;

        for (let i = 0; i < totalDays; i++)
        {
            const dayTimestamp: number = startDate + i * dayInMs;
            const dayValue: number = Math.floor(dayTimestamp / dayInMs);

            const existingData = timestamps.find(
                timestamp => timestamp.day === dayValue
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
