import { ValidationTypes } from "@common/io/ResponseTypes";
import Location from "@config/db/models/Location";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import {
    LocationMetricsManagementService
} from "@modules/location-management-service/services/metrics/LocationMetricsManagementService";
import {
    LocationMetricsDataValidator
} from "@modules/location-management-service/services/metrics/validator/LocationMetricsDataValidator";

import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions } from "sequelize";

const logger: pino.Logger = createLogger(module);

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
     * Calculates the metrics for a customer.
     *
     * @param params - The request parameters.
     * @param options - The options for the query.
     * @returns The companies.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async calculateCompanyMetrics(params: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateFetchLocationMetricsForCompany(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { company_id } = validation.value;

        try
        {
            const locations: Location[] = await Location.findAll({
                where: { company_id },
                ...options,
                include: [
                    {
                        model: LocationMetrics
                    }
                ]
            });

            const calculatedMetrics: ILocationMetrics = locations.reduce((acc: ILocationMetrics, location: Location): ILocationMetrics =>
            {
                const locationMetrics: ILocationMetrics = location.toJSON<ILocation>().location_metrics;

                if (locationMetrics)
                {
                    const locationReviews: number = Number(locationMetrics.total_reviews || 0);
                    const locationRating: number = Number(locationMetrics.rating || 0);

                    acc.total_reviews += locationReviews;
                    acc.total_good += Number(locationMetrics.total_good || 0);
                    acc.total_bad += Number(locationMetrics.total_bad || 0);
                    acc.rating += locationRating * locationReviews;
                }

                return acc;
            },
            {
                total_reviews: 0,
                total_good: 0,
                total_bad: 0,
                rating: 0
            });

            if (calculatedMetrics.total_reviews > 0)
            {
                calculatedMetrics.rating = calculatedMetrics.rating / calculatedMetrics.total_reviews;
            }
            else
            {
                calculatedMetrics.rating = 0;
            }

            calculatedMetrics.rating = calculatedMetrics.total_reviews > 0 ? calculatedMetrics.rating / calculatedMetrics.total_reviews : 0;

            return calculatedMetrics;
        }
        catch (error)
        {
            const errorMessage = `Failed to calculate metrics for location ${company_id}. ${error.message}`;
            logger.error(errorMessage);
            throw new ServerError(ServerError.INTERNAL, errorMessage);
        }
    }

    /**
     * Updates or creates a location metrics.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The updated or created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location update or creation fails.
     */
    public async updateOrCreate(body: {}, options: FindOptions = {}): Promise<ILocationMetrics>
    {
        const validation: ValidationResult = LocationMetricsDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { location_id, ...fieldsToUpdate } = validation.value;

        try
        {
            const existingMetrics: LocationMetrics = await LocationMetrics.findOne({ where: { location_id }, ...options });

            if (existingMetrics)
            {
                const updates: Partial<ILocationMetrics> = this.prepareUpdates(existingMetrics, fieldsToUpdate);
                await existingMetrics.update(updates, options);

                return <ILocationMetrics> this.validateOutput(existingMetrics.dataValues);
            }

            const newMetrics: LocationMetrics = await LocationMetrics.create({
                LocationMetrics, ...fieldsToUpdate,
                updated_at: Date.now()
            }, options);

            return <ILocationMetrics> this.validateOutput(newMetrics.dataValues);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update or create location metrics: ${error.message}`);
        }
    }

    /**
     * Prepares updates for a location metrics.
     *
     * @param existingMetrics - The existing location metrics.
     * @param fieldsToUpdate - The fields to update.
     * @returns The updates to apply.
     */
    private prepareUpdates(existingMetrics: LocationMetrics, fieldsToUpdate: Partial<ILocationMetrics>): Partial<ILocationMetrics>
    {
        const updates: Partial<ILocationMetrics> = { updated_at: Date.now() };

        for (const [
            key,
            value
        ] of Object.entries(fieldsToUpdate))
        {
            if (value !== undefined && key in existingMetrics)
            {
                if (key === "rating")
                {
                    updates[key] = Number(value);
                }
                else
                {
                    updates[key] = Number(existingMetrics[key]) + Number(value);
                }
            }
        }

        return updates;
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
