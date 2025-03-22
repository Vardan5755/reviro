import { IById, IMetricParams } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IChartData,
    ILocationMetrics
} from "@modules/company-service/services/io/IMetrics";
import {
    LocationMetricsService
} from "@modules/location-service/services/metrics/LocationMetricsService";
import {
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing companies.
 */
export class LocationMetricsServiceImpl implements LocationMetricsService
{
    /**
     * Singleton instance of LocationMetricsService.
     * @private
     */
    private static instance: LocationMetricsService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationMetricsService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of LocationMetricsService.
     *
     * @returns The singleton instance of LocationMetricsService.
     */
    public static getInstance(): LocationMetricsService
    {
        if (!LocationMetricsServiceImpl.instance)
        {
            LocationMetricsServiceImpl.instance = new LocationMetricsServiceImpl(Enforce);
        }

        return LocationMetricsServiceImpl.instance;
    }

    /**
     * Creates a new location metrics.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async create(body: Partial<ILocationMetrics>, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        let locationMetrics: LocationMetrics;

        try
        {
            locationMetrics = await LocationMetrics.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location metrics with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ILocationMetrics> this.validateOutput(locationMetrics.toJSON<ILocationMetrics>());
    };

    /**
     * Updates a location metrics.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The updated location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location update fails.
     */
    public async update(body: Partial<ILocationMetrics>, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const { id, ...updatedValues } = body;

        let updatedMetrics: LocationMetrics;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedMetrics]
            ] = await LocationMetrics.update(updatedValues, {
                where: { location_id: id },
                returning: true,
                individualHooks: true,
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location metrics with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedMetrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location metrics with location ID ${id} not found.`);
        }

        return <ILocationMetrics> this.validateOutput(updatedMetrics.toJSON<ILocationMetrics>());
    }

    /**
     * Gets a location by ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const { location_id } = body;

        let metrics: LocationMetrics;

        try
        {
            metrics = await LocationMetrics.findOne({ where: { location_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get location metrics by location id with error:  ${error.message}`);
        }

        if (!metrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find location metrics with location id ${location_id} `);
        }

        return <ILocationMetrics> this.validateOutput(metrics.toJSON<ILocationMetrics>());
    };

    /**
     * Fetches the location metrics with filters.
     *
     * @param params - The request parameters.
     * @param options - The options for the query.
     * @returns The location metrics.
     * @throws ValidationError if validation fails.
     * @throws ServerError if metrics retrieval fails.
     */
    public async fetchWithFilters(params: Partial<IMetricParams>, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const { id, start_date, end_date } = params;

        const isDateRangeFilterExists: boolean = !!start_date && !!end_date;

        try
        {
            const metric: LocationMetrics = await LocationMetrics.findOne({ where: { location_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ILocationMetrics = metric.toJSON<ILocationMetrics>();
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

            return <ILocationMetrics> this.validateOutput(metricsData);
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
     * @param location - The location to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(location: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ILocationMetrics | ILocationMetrics[] | IPaginatedResult<ILocationMetrics>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: LocationMetricsDataValidator.outputValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](location);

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
