import { ValidationTypes } from "@common/io/ResponseTypes";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IChartData,
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    LocationMetricsManagementService
} from "@modules/location-management-service/services/metrics/LocationMetricsManagementService";
import {
    LocationMetricsDataValidator
} from "@modules/location-management-service/services/metrics/validator/LocationMetricsDataValidator";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing companies.
 */
export class LocationMetricsManagementServiceImpl implements LocationMetricsManagementService
{
    /**
     * Singleton instance of LocationMetricsManagementService.
     * @private
     */
    private static instance: LocationMetricsManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationMetricsManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of LocationMetricsManagementService.
     *
     * @returns The singleton instance of LocationMetricsManagementService.
     */
    public static getInstance(): LocationMetricsManagementService
    {
        if (!LocationMetricsManagementServiceImpl.instance)
        {
            LocationMetricsManagementServiceImpl.instance = new LocationMetricsManagementServiceImpl(Enforce);
        }

        return LocationMetricsManagementServiceImpl.instance;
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
    public async create(body: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let locationMetrics: LocationMetrics;

        try
        {
            locationMetrics = await LocationMetrics.create({ ...validation.value }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location metrics with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ILocationMetrics> this.validateOutput(locationMetrics.dataValues);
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
    public async update(body: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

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

        return <ILocationMetrics> this.validateOutput(updatedMetrics.dataValues);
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
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { location_id } = validation.value;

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
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find location metrics with location id ${LocationMetrics} `);
        }

        return <ILocationMetrics> this.validateOutput(metrics.dataValues);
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
    public async fetchWithFilters(params: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateFetchLocationMetricsWithFilter(params);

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

            const metric: LocationMetrics = await LocationMetrics.findOne({ where: { location_id: id }, ...options });

            if (!metric)
            {
                return {};
            }

            const metricsData: ILocationMetrics = metric.toJSON<ILocationMetrics>();
            const filteredChartData: IChartData[] = isDaysFilterExists ? (metricsData.chart_data || []).filter((data: IChartData): boolean => data.timestamp >= cutoffTime) : metricsData.chart_data;
            metricsData.chart_data = isDaysFilterExists ? this.fillMissingDays(filteredChartData, cutoffTime, days) : filteredChartData;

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
