import { ValidationTypes } from "@common/io/ResponseTypes";
import Location from "@config/db/models/Location";
import LocationMetrics from "@config/db/models/LocationMetrics";
import Review from "@config/db/models/Review";
import Reviewer from "@config/db/models/Reviewer";
import Subscription from "@config/db/models/Subscription";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import {
    LocationManagementService
} from "@modules/location-management-service/services/location/LocationManagementService";
import {
    LocationDataValidator
} from "@modules/location-management-service/services/location/validator/LocationDataValidator";
import {
    ReviewerConstants
} from "@modules/user-management-service/services/io/ReviewerConstants";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing locations.
 */
export class LocationManagementServiceImpl implements LocationManagementService
{
    private static instance: LocationManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of LocationManagementRouter.
     *
     * @returns The singleton instance of LocationManagementRouter.
     */
    public static getInstance(): LocationManagementService
    {
        if (!LocationManagementServiceImpl.instance)
        {
            LocationManagementServiceImpl.instance = new LocationManagementServiceImpl(Enforce);
        }

        return LocationManagementServiceImpl.instance;
    }

    /**
     * Creates a new location.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let location: Location;

        try
        {
            // const compressedImage: Buffer = await FileHelper.compressImage(validation.value.image);
            location = await Location.create({
                ...validation.value,
                image: validation.value.image
            }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ILocation> this.validateOutput(location.dataValues);
    };

    /**
     * Creates multiple locations.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The created locations.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async bulkCreate(body: {}[], options: FindOptions = {}): Promise<ILocation[]>
    {
        const validation: ValidationResult = LocationDataValidator.validateBulkCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let locations: Location[];

        try
        {
            // const compressedImage: Buffer = await FileHelper.compressImage(validation.value.image);

            locations = await Location.bulkCreate({
                ...validation.value
                // image: compressedImage
            }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${error.message}`);
        }

        const plainLocations: ILocation[] = [];

        for (const location of locations)
        {
            plainLocations.push(location.get({ plain: true }));
        }

        return <ILocation[]> this.validateOutput(plainLocations, ValidationTypes.BULK);
    }

    /**
     * Updates a location.
     *
     * @param body - The request body containing location data.
     * @returns The updated location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location update fails.
     */
    public async update(body: {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedLocation: Location;
        let updatedCount: number;

        try
        {
            // if (updatedValues?.image)
            // {
            //     updatedValues.image = await FileHelper.compressImage(validation.value.image);
            // }

            [
                updatedCount,
                [updatedLocation]
            ] = await Location.update(updatedValues, {
                where: { location_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedLocation)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with ID ${id} not found.`);
        }

        return <ILocation> this.validateOutput(updatedLocation.dataValues);
    }

    /**
     * Deletes a location by ID.
     *
     * @param body - The request body containing location ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = LocationDataValidator.validateDeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Location.destroy({ where: { location_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete location with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Gets a location by ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let location: Location;

        try
        {
            location = await Location.findByPk(validation.value.id, {
                ...options,
                include: [
                    Review,
                    Subscription
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get location by id with error:  ${error.message}`);
        }

        if (!location)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with location id ${validation.value.id} does not exist`);
        }

        return <ILocation> this.validateOutput(location.toJSON<ILocation>());
    };

    /**
     * Gets all locations.
     *
     * @returns An array of all locations with specified attributes.
     * @throws ServerError if location retrieval fails.
     * @param params - The pagination parameters.
     * @param options The options for the query.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<ILocation>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "location_id",
            searchFields: ["address"]
        });

        let locations: IPaginatedResult<Location>;

        try
        {
            locations = await PaginationUtils.paginate(Location, paginationParams, {
                where: filters, ...options,
                include: [
                    {
                        model: Review,
                        include: [
                            {
                                model: Reviewer,
                                attributes: [
                                    ReviewerConstants.REVIEWER_ID,
                                    ReviewerConstants.EMAIL
                                ]
                            }
                        ]
                    },
                    { model: Subscription },
                    { model: LocationMetrics }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all locations with error:  ${error.message}`);
        }

        const plainLocations: ILocation[] = [];

        for (const location of locations.data)
        {
            plainLocations.push(location.toJSON<ILocation>());
        }

        return <IPaginatedResult<ILocation>> this.validateOutput({
            data: plainLocations,
            pages: locations.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param location
     * @param type
     */
    public validateOutput(location: {} | {} [], type: ValidationTypes = ValidationTypes.SINGLE): ILocation | ILocation[] | IPaginatedResult<ILocation>
    {
        const validationMethods: Record<ValidationTypes, (data: {}) => ValidationResult> = {
            [ValidationTypes.SINGLE]: LocationDataValidator.outputValidate,
            [ValidationTypes.ALL]: LocationDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: LocationDataValidator.outputAttributesValidate,
            [ValidationTypes.BULK]: LocationDataValidator.outputBulkValidate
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
