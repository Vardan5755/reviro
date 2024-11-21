import { ValidationTypes } from "@common/io/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Location from "../../../config/db/models/Location";
import { ILocation } from "./io/ILocation";
import { LocationManagementService } from "./LocationManagementService";
import { LocationDataValidator } from "./validator/LocationDataValidator";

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
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async create(body: {}): Promise<ILocation>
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
            });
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
    public async bulkCreate(body: {}[], options: FindOptions = {}): Promise<ILocation>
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

        const locationList: ILocation[] = [];

        for (const customer of locations)
        {
            locationList.push(customer.get({ plain: true }));
        }

        return <ILocation> this.validateOutput(locationList, ValidationTypes.ALL);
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
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async fetchById(body: {}): Promise<ILocation>
    {
        const validation: ValidationResult = LocationDataValidator.validateFetchByIdRequestBody(body);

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
     * Gets all locations.
     *
     * @returns An array of all locations with specified attributes.
     * @throws ServerError if location retrieval fails.
     */
    public async fetchAll(options: FindOptions = {}): Promise<ILocation[]>
    {
        let locations: Location[];

        try
        {
            locations = await Location.findAll(options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all Locations with error:  ${error.message}`);
        }

        const locationList: ILocation[] = [];

        for (const location of locations)
        {
            locationList.push(location.get({ plain: true }));
        }

        return <Array<ILocation>> this.validateOutput(locationList, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param location
     * @param type
     */
    public validateOutput(location: ILocation | ILocation[], type: ValidationTypes = ValidationTypes.SINGLE): ILocation | ILocation[]
    {
        const validationMethods: Record<ValidationTypes, (data: {}) => ValidationResult> = {
            [ValidationTypes.SINGLE]: LocationDataValidator.outputValidate,
            [ValidationTypes.ALL]: LocationDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: LocationDataValidator.outputAttributesValidate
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
