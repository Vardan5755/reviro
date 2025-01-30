import { Constants } from "@common/io/Constants";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import LocationMetrics from "@config/db/models/LocationMetrics";
import Review from "@config/db/models/Review";
import Shipping from "@config/db/models/Shipping";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ILocation,
    ILocationBulk,
    ILocationBulkSelf
} from "@modules/location-service/services/io/ILocation";
import {
    LocationService
} from "@modules/location-service/services/location/LocationService";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
// import {
//     IGenerateTemplateGroup
// } from "@modules/location-service/services/template/generator/io/IGenerator";
// import {
//     TemplateServiceImpl
// } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import {
    ISubscription
} from "@modules/payment-service/services/io/ISubscription";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {
    ICustomer,
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { ImageUtils } from "@utils/image/ImageUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing locations.
 */
export class LocationServiceImpl implements LocationService
{
    /**
     * Singleton instance of LocationServiceImpl.
     * @private
     */
    private static instance: LocationService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of LocationBaseRouter.
     *
     * @returns The singleton instance of LocationBaseRouter.
     */
    public static getInstance(): LocationService
    {
        if (!LocationServiceImpl.instance)
        {
            LocationServiceImpl.instance = new LocationServiceImpl(Enforce);
        }

        return LocationServiceImpl.instance;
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
    public async create(body: Partial<ILocationBulk>, options: FindOptions = {}): Promise<ILocation[]>
    {
        let locations: Location[];

        try
        {
            if (!options.include || !Object.keys(options.include).length)
            {
                options.include = [
                    { model: Subscription, as: "subscription" },
                    { model: Shipping, as: "shipping" }
                ];
            }

            const {
                customer_id,
                company_id,
                ...validData
            } = body;

            const locationData: ILocation[] = validData.locations.map((location: ILocation): ILocation => ({
                ...location,
                shipping: {
                    ...location.shipping,
                    company_id,
                    customer_id
                },
                subscription: {
                    ...validData.subscription,
                    company_id,
                    customer_id
                },
                company_id,
                customer_id
            }));

            locations = await Location.bulkCreate(locationData, options);

            // await Promise.all(locations.map(async (location: Location): Promise<IGenerateTemplateGroup> => TemplateServiceImpl.getInstance().fetchByLocationId({ location_id: location.location_id })));
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        const plainLocations: ILocation[] = [];

        for (const location of locations)
        {
            plainLocations.push(location.toJSON<ILocation>());
        }

        return <ILocation[]> this.validateOutput(plainLocations, ValidationTypes.BULK);
    };

    /**
     * Creates a new location self.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async createSelf(body: ILocationBulkSelf, options: FindOptions = {}): Promise<ILocation[]>
    {
        let locations: Location[];
        let customer: Partial<ICustomer>;

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();
        const {
            email,
            ...validData
        } = body;

        try
        {
            customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email }, true, {
                attributes: ["customer_id"],
                include: [{ model: Company, attributes: ["company_id"] }],
                transaction
            });
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create location self with error:  ${error.message}`);
        }

        if (!customer.companies || !customer.companies.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with email ${email} doesn't have any companies.`);
        }

        const customer_id: string = customer.customer_id;
        const company_id: string = customer.companies[0].company_id;

        try
        {
            const locationData: ILocation[] = validData.locations.map((location: ILocation): ILocation => ({
                ...location,
                company_id,
                customer_id
            }));

            locations = await Location.bulkCreate(locationData, {
                ...options,
                transaction
            });

            // await Promise.all(locations.map(async (location: Location): Promise<IGenerateTemplateGroup> => TemplateServiceImpl.getInstance().fetchByLocationId({ location_id: location.location_id })));

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create location self with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        const plainLocations: ILocation[] = [];

        for (const location of locations)
        {
            plainLocations.push(location.toJSON<ILocation>());
        }

        await CustomerServiceImpl.getInstance().update({
            id: customer_id,
            onboarding_status: OnboardingStatuses.LOCATION_CREATED
        });

        SocketManager.getInstance().broadcast(SocketEvents.SELF_ONBOARDING, {
            onboarding_status: OnboardingStatuses.LOCATION_CREATED
        });

        return <ILocation[]> this.validateOutput(plainLocations, ValidationTypes.BULK);
    };

    /**
     * Updates a location.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @returns The updated location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location update fails.
     */
    public async update(body: Partial<ILocation>, options: FindOptions = {}): Promise<ILocation>
    {
        const { id, shipping, subscription, ...updatedValues } = body;

        let updatedLocation: Location;

        try
        {
            updatedLocation = await Location.findByPk(id, {
                ...options,
                include: [
                    LocationMetrics,
                    Shipping,
                    Subscription
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update location with error:  ${error.message}`);
        }

        if (!updatedLocation)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with ID ${id} not found.`);
        }

        await this.updateAssociatedEntities(updatedLocation, subscription, shipping, updatedValues, options);

        await updatedLocation.update(updatedValues, {
            transaction: options.transaction,
            returning: true
        });

        return <ILocation>updatedLocation.toJSON<ILocation>();
    }

    /**
     * Deletes a location by ID.
     *
     * @param body - The request body containing location ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let location: Location;

        try
        {
            location = await Location.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete location with error:  ${error.message}`);
        }

        if (!location)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with ID ${id} not found.`);
        }

        try
        {
            await ImageUtils.deleteImage(location.image);
            await location.destroy({ force: true });
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete customer images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        return { id };
    };

    /**
     * Gets a location by ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @param shouldThrow - Whether to throw an error if location is not found.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, shouldThrow: boolean = true): Promise<ILocation>
    {
        const { id } = body;
        let location: Location;

        const matched: RegExpMatchArray = id.match(Constants.MATCHERS.UUID_V4);

        let locationIdOrSlug: string = "location_id";

        if (!matched)
        {
            locationIdOrSlug = "slug";
        }

        try
        {
            location = await Location.findOne({
                where: {
                    [locationIdOrSlug]: id
                },
                include: [
                    Review,
                    Shipping,
                    Subscription,
                    LocationMetrics
                ],
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get location by id with error:  ${error.message}`);
        }

        if (!location)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Location with location id ${id} does not exist`);
            }

            return null;
        }

        return <ILocation> this.validateOutput(location.toJSON<ILocation>(), Object.keys(options).length ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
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

        let locations: IPaginatedResult<ILocation>;

        try
        {
            locations = await PaginationUtils.paginate<Location, ILocation>(Location, paginationParams, {
                where: filters,
                ...options,
                include: [
                    Subscription,
                    Shipping,
                    LocationMetrics,
                    {
                        model: Review,
                        limit: 1,
                        order: [
                            [
                                "time",
                                "DESC"
                            ]
                        ]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all locations with error:  ${error.message}`);
        }

        return <IPaginatedResult<ILocation>> this.validateOutput(locations, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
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
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: LocationDataValidator.outputValidate,
            [ValidationTypes.ALL]: LocationDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: LocationDataValidator.outputArrayAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: LocationDataValidator.outputAttributesValidate,
            [ValidationTypes.BULK]: LocationDataValidator.outputBulkValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](location);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }

    /**
     * Updates the associated entities of a location.
     *
     * @param updatedLocation - The updated location.
     * @param subscription - The updated subscription.
     * @param shipping - The updated shipping.
     * @param options - The options for the query.
     * @param updatedValues - The updated values.
     */
    private async updateAssociatedEntities(updatedLocation: Location, subscription: ISubscription, shipping: IShipping, updatedValues: Partial<ILocation>, options: FindOptions): Promise<void>
    {
        try
        {
            if (subscription)
            {
                if (updatedLocation.subscription)
                {
                    await updatedLocation.subscription.update(subscription, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
                else
                {
                    await updatedLocation.$create("subscription", {
                        location_id: updatedLocation.location_id,
                        company_id: updatedLocation.company_id,
                        customer_id: updatedLocation.customer_id,
                        ...subscription
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (shipping)
            {
                if (updatedLocation.shipping)
                {
                    await updatedLocation.shipping.update(shipping, options);
                }
                else
                {
                    await updatedLocation.$create("shipping", {
                        location_id: updatedLocation.location_id,
                        company_id: updatedLocation.company_id,
                        customer_id: updatedLocation.customer_id,
                        ...shipping
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (subscription || shipping)
            {
                await updatedLocation.reload({
                    include: [
                        Shipping,
                        Subscription,
                        LocationMetrics
                    ],
                    transaction: options.transaction
                });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update location associated entities with error:  ${error.message}`);
        }

        if (updatedValues.image)
        {
            updatedValues.image = await ImageUtils.updateImage(updatedLocation.image, updatedValues.image);
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
