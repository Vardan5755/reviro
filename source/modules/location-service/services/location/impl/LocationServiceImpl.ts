import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody, IOldestDate } from "@common/io/ICustomService";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import LocationMetrics from "@config/db/models/LocationMetrics";
import Review from "@config/db/models/Review";
import Shipping from "@config/db/models/Shipping";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { AuthConstants } from "@modules/auth-service/controllers/io/AuthConstants";
import {
    CustomerOrderServiceImpl
} from "@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl";
import { ItemServiceImpl } from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { PartnerServiceImpl } from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import {
    ILocation,
    ILocationBulk,
    ILocationBulkSelf,
} from "@modules/location-service/services/io/ILocation";
import { LocationService } from "@modules/location-service/services/location/LocationService";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer, OnboardingStatuses } from "@modules/user-service/services/io/ICustomer";
import { DateUtils } from "@utils/date/DateUtils";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import process from "node:process";
import pino from "pino";
import { FindOptions, Op, Transaction } from "sequelize";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import { IGenerateTemplateGroup } from "@modules/location-service/services/template/generator/io/IGenerator";
import { TemplateServiceImpl } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { BadRequestError } from "@errors/BadRequestError";
import { OrderStatus } from "@modules/fulfillment-service/services/order/io/IOrder";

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
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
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
            LocationServiceImpl.instance = new LocationServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return LocationServiceImpl.instance;
    }

    /**
     * Creates a new location.
     *
     * @param body - The request body containing location data.
     * @param options - The options for the query.
     * @param isOnboardingFlow - Whether the location creation is part of the onboarding flow.
     * @returns The created location.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location creation fails.
     */
    public async create(body: Partial<ILocationBulk>, options: FindOptions = {}, isOnboardingFlow: boolean = false): Promise<ILocation[]>
    {
        let locations: Location[];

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

        await this.checkSlugsAndPlaceIdsUniqueness(locationData);

        let transaction: Transaction = null;

        if (!options.transaction)
        {
            transaction = await PostgresManager.getInstance().sequelize.transaction();
            options.transaction = transaction;
        }

        try
        {
            if (!options.include || !Object.keys(options.include).length)
            {
                options.include = [{ model: Shipping, as: "shipping" }];
            }

            locations = await Location.bulkCreate(locationData, options);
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

        try
        {
            if (!isOnboardingFlow)
            {
                await this.adjustLocationsMidSubscription(company_id, locationData);
            }

            if (transaction)
            {
                await transaction.commit();
            }
        }
        catch (error)
        {
            if (transaction)
            {
                await transaction.rollback();
            }

            throw new ServerError(ServerError.INTERNAL, `Failed to create location with error:  ${error.message}`);
        }

        const disableCron: boolean = process.env.DISABLE_CRON === "true";

        if (!disableCron && !isOnboardingFlow)
        {
            await ReviewServiceImpl.getInstance().initiateFetchReviewsJob(plainLocations);
        }

        if (!options.transaction)
        {
            await Promise.all(locations.map(
                async (location: Location): Promise<IGenerateTemplateGroup> =>
                    TemplateServiceImpl.getInstance().fetchByLocationId({ location_id: location.location_id })
            ));
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.LOCATION);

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
        let customer: ICustomer;

        const {
            email,
            ...validData
        } = body;

        try
        {
            customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email }, true, {
                include: [
                    {
                        model: Company,
                        attributes: ["company_id"],
                        include: [
                            {
                                model: Subscription,
                                attributes: [
                                    "subscription_id",
                                    "start_date",
                                    "company_id",
                                    "customer_id",
                                    "currency",
                                    "price_id",
                                    "licence_billing_cycle",
                                    "created_at",
                                    "updated_at"
                                ]
                            }
                        ]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create location self with error:  ${error.message}`);
        }

        if (!customer.companies || !customer.companies.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with email ${email} doesn't have any companies.`);
        }

        const customer_id: string = customer.customer_id;
        const company_id: string = customer.companies[0].company_id;

        const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, {
            subject: customer.customer_id,
            expiresIn: Constants.DEFAULT_JWT_EXPIRATION
        }, customer.password);

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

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

            await this.publishCustomerOnboardedEvent(customer, access_token);

            const disableCron: boolean = process.env.DISABLE_CRON === "true";

            if (!disableCron)
            {
                await ReviewServiceImpl.getInstance().initiateFetchReviewsJob(locationData);
            }
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create location self with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        try
        {
            const plainLocations: ILocation[] = [];

            for (const location of locations)
            {
                plainLocations.push({ access_token: `${AuthConstants.BEARER_PREFIX}${access_token}`, ...location.toJSON<ILocation>() });
            }

            await CustomerServiceImpl.getInstance().update({
                id: customer_id,
                onboarding_status: OnboardingStatuses.LOCATION_CREATED
            }, { transaction });

            if (process.env.IS_FULFILLMENT_ENABLED === "true")
            {
                const partner: IPartner = await PartnerServiceImpl.getInstance().fetchById({
                    id: process.env.PARTNER_ID
                }, { transaction });

                if (!partner)
                {
                    throw new BadRequestError(BadRequestError.INVALID_REQUEST, `No partner found for company ${company_id}`);
                }

                const itemIds: string[] = [
                    process.env.ITEM_ID_1,
                    process.env.ITEM_ID_2,
                    process.env.ITEM_ID_3
                ];

                const items: IPaginatedResult<IItem> = await ItemServiceImpl.getInstance().fetchAll({ limit: itemIds.length }, {
                    where: {
                        item_id: { [Op.in]: itemIds }
                    }, transaction
                });

                const itemsData: Partial<IItem>[] = items.data.map((item: IItem): Partial<IItem> => ({
                    item_id: item.item_id,
                    order_quantity: item.batch_quantity || item.min_order_quantity,
                    batch_size: item.batch_size
                }));

                for (const location of plainLocations)
                {
                    await CustomerOrderServiceImpl.getInstance().create({
                        status: OrderStatus.ORDER_CREATED,
                        customer_id,
                        company_id,
                        location_id: location.location_id,
                        partner_id: partner?.partner_id,
                        priority: DateUtils.calculatePriority(customer.companies[0]?.subscription?.start_date),
                        items: itemsData
                    }, { transaction });
                }
            }

            SocketManager.getInstance().broadcast(SocketEvents.SELF_ONBOARDING, {
                onboarding_status: OnboardingStatuses.LOCATION_CREATED
            });

            await transaction.commit();

            await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.LOCATION);

            return <ILocation[]> this.validateOutput(plainLocations, ValidationTypes.BULK);
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create location self with error:  ${error.message}`);
        }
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
        const { id, shipping, ...updatedValues } = body;

        let locationToUpdate: Location;

        try
        {
            locationToUpdate = await Location.findByPk(id, {
                ...options,
                include: [
                    LocationMetrics,
                    Shipping
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update location with error:  ${error.message}`);
        }

        if (!locationToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Location with ID ${id} not found.`);
        }

        await this.updateAssociatedEntities(locationToUpdate, shipping, updatedValues, options);

        await locationToUpdate.update(updatedValues, {
            transaction: options.transaction,
            returning: true
        });

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.LOCATION);

        return <ILocation>locationToUpdate.toJSON<ILocation>();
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
            await FileUtils.deleteImage(location.image);
            await location.destroy();
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete customer images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        await this.adjustLocationsMidSubscription(location.company_id, [], -1);

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.LOCATION);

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

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.LOCATION);

        const cachedLocation: ILocation = await this.cacheUtils.get<ILocation>(cacheKey);

        if (cachedLocation)
        {
            return cachedLocation;
        }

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

        const validatedOutput = <ILocation> this.validateOutput(location.toJSON<ILocation>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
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

        return <IPaginatedResult<ILocation>> this.validateOutput(locations, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Gets a location the oldest review by location ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */

    public async fetchOldestReviewDateByLocationId(body: Partial<IById>, options: FindOptions = {}): Promise<IOldestDate>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:oldest-location-review-date:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.LOCATION);

        const cachedDate: IOldestDate = await this.cacheUtils.get(cacheKey);

        if (cachedDate)
        {
            return cachedDate;
        }

        let timestamp: number;

        try
        {
            timestamp = await Review.min('time', {
                where: { location_id: id },
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch oldest review date: ${error.message}`);
        }

        if (!timestamp)
        {
            throw new ServerError(ServerError.NOT_FOUND, `No reviews found for location id ${id}`);
        }

        await this.cacheUtils.put(cacheKey, { timestamp });

        return { timestamp };
    }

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
     * Publishes events for the customer onboarded.
     *
     * @param customer - The customer.
     * @param access_token - The access token.
     * @throws ServerError if publishing fails
     * @private
     */
    private async publishCustomerOnboardedEvent(customer: ICustomer, access_token: string): Promise<void>
    {
        const { queues } = RabbitConfig;

        try
        {
            const onboardCustomerData = {
                from: process.env.FROM_MAIL,
                to: customer.email,
                subject: SendGridTemplates[Actions.ONBOARD_CUSTOMER].subject,
                data: {
                    action: Actions.ONBOARD_CUSTOMER,
                    customer_id: customer.customer_id,
                    first_name: customer.first_name,
                    last_name: customer.last_name,
                    access_token: access_token
                }
            };

            logger.info(onboardCustomerData, "Onboard customer data");

            await RabbitManager.getInstance().publish(onboardCustomerData,
                queues.notificationCommand.exchange,
                queues.notificationCommand.bindingKey
            );
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to publish customer onboarded event: ${error.message}`);
        }
    }

    /**
     * Adjusts the number of locations mid-subscription.
     *
     * @param company_id - The ID of the company.
     * @param locationsDelta - The number of locations to adjust.
     * @param locations - The locations to adjust.
     * @throws ServerError if adjustment fails
     * @private
     */
    private async adjustLocationsMidSubscription(company_id: string, locations: ILocation[], locationsDelta: number = locations.length): Promise<void>
    {
        try
        {
            await StripeServiceImpl.getInstance().adjustLocationsMidSubscription(company_id, locationsDelta, locations);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to adjust locations mid subscription with error:  ${error.message}`);
        }
    }

    /**
     * Updates the associated entities of a location.
     *
     * @param locationToUpdate - The updated location.
     * @param shipping - The updated shipping.
     * @param options - The options for the query.
     * @param updatedValues - The updated values.
     */
    private async updateAssociatedEntities(locationToUpdate: Location, shipping: IShipping, updatedValues: Partial<ILocation>, options: FindOptions): Promise<void>
    {
        try
        {
            if (shipping)
            {
                if (locationToUpdate.shipping)
                {
                    await locationToUpdate.shipping.update(shipping, options);
                }
                else
                {
                    await locationToUpdate.$create("shipping", {
                        location_id: locationToUpdate.location_id,
                        company_id: locationToUpdate.company_id,
                        customer_id: locationToUpdate.customer_id,
                        ...shipping
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (shipping)
            {
                await locationToUpdate.reload({
                    include: [
                        Shipping,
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

        if (Object.keys(updatedValues).includes("image"))
        {
            await FileUtils.deleteImage(locationToUpdate.image);
        }
    }

    /**
     * Checks the uniqueness of slugs in the provided locations.
     *
     * @param locations - The locations to check.
     * @throws ValidationError if duplicate slugs are found.
     * @private
     */
    private async checkSlugsAndPlaceIdsUniqueness(locations: ILocation[]): Promise<void>
    {
        await Promise.all([
            this.checkFieldUniqueness(locations, "slug"),
            this.checkFieldUniqueness(locations, "place_id")
        ]);
    }

    private async checkFieldUniqueness(locations: ILocation[], field: keyof ILocation): Promise<void>
    {
        const inputValues: string[] = locations.map((location: ILocation): string => location[field] as string);

        const seen = new Set<string>();
        const inBatchDuplicates = new Set<string>();

        for (const value of inputValues)
        {
            if (seen.has(value))
            {
                inBatchDuplicates.add(value);
            }
            else
            {
                seen.add(value);
            }
        }

        if (inBatchDuplicates.size > 0)
        {
            throw new ValidationError(
                ValidationError.DUPLICATE_ENTRY,
                `Duplicate ${field}s found in input: ${[...inBatchDuplicates].join(", ")}`,
                [field],
                { resource: ResourceTypes.LOCATION, conflicts: [...inBatchDuplicates] }
            );
        }

        const existingLocations: Location[] = await Location.findAll({
            where: { [field]: inputValues }
        });

        const existingValues: string[] = existingLocations.map((location: Location) => location[field]);

        if (existingValues.length > 0)
        {
            throw new ValidationError(
                ValidationError.DUPLICATE_ENTRY,
                `${field.charAt(0).toUpperCase() + field.slice(1)}(s) already exist: ${existingValues.join(", ")}`,
                [field],
                { resource: ResourceTypes.LOCATION, conflicts: existingValues }
            );
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
