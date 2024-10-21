import { ValidationResult } from "joi";
import { LocationDataValidator } from "./validator/LocationDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import { ServerError } from "../../../errors/ServerError";
import { ILocation } from "./io/ILocation";
import { Location } from "../../../config/db/models/Location";
import { ValidationTypes } from "./io/ResponseTypes";

/**
 * Service class for managing locations.
 */
export class LocationManagementService
{
    private static instance: LocationManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use LocationManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of LocationManagementRouter.
     *
     * @returns The singleton instance of LocationManagementRouter.
     */
    public static getInstance(): LocationManagementService
    {
        if (!LocationManagementService.instance)
        {
            LocationManagementService.instance = new LocationManagementService(Enforce);
        }

        return LocationManagementService.instance;
    }

    /**
     * Creates a new location.
     *
     * @param body - The request body containing location data.
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async createLocation(body: {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateCreateLocationRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let location: Location;

        try
        {
            location = await Location.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ILocation> this.validateOutput(location.dataValues);
    };

    /**
     * Deletes a location by ID.
     *
     * @param body - The request body containing location ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location deletion fails.
     */
    public async deleteLocation(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = LocationDataValidator.validateDeleteLocationRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number | null;

        try
        {
            deleteCount = await Location.destroy({ where: { location_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete location with error:  ${error.message}`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a location.
     *
     * @param body - The request body containing location data.
     * @returns The updated location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location update fails.
     */
    public async updateLocation(body: {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateUpdateLocationRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedLocation: Location;
        let updatedCount: number;

        try
        {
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
     * Gets a location by ID.
     *
     * @param body - The request body containing location ID.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async getLocationById(body: {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateGetLocationByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let location: Location;

        try
        {
            location = await Location.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get location by id with error:  ${error.message}`);
        }

        if (!location)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with location id ${validation.value.id} does not exist`);
        }

        return <ILocation> this.validateOutput(location.dataValues);
    };

    /**
     * Gets all locations with the stops and locations associated to it.
     *
     * @returns An array of all locations with specified attributes.
     * @throws ServerError if location retrieval fails.
     */
    public async getLocations(): Promise<ILocation[]>
    {
        let locations: Location[];

        try
        {
            locations = await Location.findAll();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all Locations with error:  ${error.message}`);
        }

        const locationList: Location[] = [];

        for (let location of locations)
        {
            locationList.push(location.get({ plain: true }));
        }

        return <Array<ILocation>> this.validateOutput(locationList, ValidationTypes.ALL);
    };

    /**
     * Gets all locations with the specified attributes.
     *
     * @returns An array of all locations.
     * @throws ServerError if location retrieval fails.
     */
    public async getSpecifiedAttributes(...attributes: string[]): Promise<Array<Partial<ILocation>>>
    {
        const validation: ValidationResult = LocationDataValidator.validateGetLocationSpecifiedAttributesRequestBody(attributes);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let locations: Location[];

        try
        {
            locations = await Location.findAll({ attributes: validation.value });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all Locations with error:  ${error.message}`);
        }

        const locationList: Location[] = [];

        for (let location of locations)
        {
            locationList.push(location.get({ plain: true }));
        }

        return <Array<Partial<ILocation>>> this.validateOutput(locationList, ValidationTypes.ATTRIBUTES);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param location
     * @param type
     */
    private validateOutput(location: Location | Location[], type: ValidationTypes = ValidationTypes.SINGLE): ILocation | ILocation[]
    {
        const validationMethods: Record<ValidationTypes, (data: {}) => ValidationResult> = {
            [ValidationTypes.SINGLE]: LocationDataValidator.outputValidate,
            [ValidationTypes.ALL]: LocationDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: LocationDataValidator.outputAttributesValidate
        };

        let outputValidation: ValidationResult = validationMethods[type](location);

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
