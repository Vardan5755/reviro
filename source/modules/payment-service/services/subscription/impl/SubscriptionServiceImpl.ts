import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { SubscriptionService } from "@modules/payment-service/services/subscription/SubscriptionService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Subscription from "../../../../../config/db/models/Subscription";
import { ISubscription } from "../../io/ISubscription";
import { SubscriptionDataValidator } from "../validator/SubscriptionDataValidator";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing subscriptions.
 */
export class SubscriptionServiceImpl implements SubscriptionService
{
    /**
     * Singleton instance of SubscriptionService.
     * @private
     */
    private static instance: SubscriptionService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionService.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of SubscriptionService.
     *
     * @returns The singleton instance of SubscriptionService.
     */
    public static getInstance(): SubscriptionService
    {
        if (!SubscriptionServiceImpl.instance)
        {
            SubscriptionServiceImpl.instance = new SubscriptionServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return SubscriptionServiceImpl.instance;
    }

    /**
     * create a subscription.
     *
     * @param body - The request body containing subscription data.
     * @param options - The options for the query.
     * @returns The create subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create subscription fails.
     */
    public async create(body: Partial<ISubscription>, options: FindOptions = {}): Promise<ISubscription>
    {
        let subscription: Subscription;

        try
        {
            subscription = await Subscription.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create subscription with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SUBSCRIPTION);

        return <ISubscription> this.validateOutput(subscription.toJSON<ISubscription>());
    };

    /**
     * update a subscription.
     *
     * @param body - The request body containing subscription data.
     * @returns The update subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create subscription fails.
     */
    public async update(body: Partial<ISubscription>): Promise<ISubscription>
    {
        const { id, ...updatedValues } = body;

        let updatedSubscription: Subscription;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedSubscription]
            ] = await Subscription.update(updatedValues, {
                where: { subscription_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed update subscription with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedSubscription)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SUBSCRIPTION);

        return <ISubscription> this.validateOutput(updatedSubscription.toJSON<ISubscription>());
    };

    /**
     * delete a subscription.
     *
     * @param body - The request body containing subscription id.
     * @returns The delete subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create subscription fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number;

        try
        {
            deleteCount = await Subscription.destroy({ where: { subscription_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete subscription with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SUBSCRIPTION);

        return { id, deleteCount };
    };

    /**
     * Gets a subscription by ID.
     *
     * @param body - The request body containing location ID.
     * @returns The subscription with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<ISubscription>
    {
        const { id } = body;
        const cacheKey: string = `${CacheKeys.SUBSCRIPTION}:${id}`;

        const cachedSubscription: ISubscription = await this.cacheUtils.get<ISubscription>(cacheKey);

        if (cachedSubscription)
        {
            return cachedSubscription;
        }

        let subscription: Subscription;

        try
        {
            subscription = await Subscription.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get subscription by id with error:  ${error.message}`);
        }

        if (!subscription)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with ID ${id} not found.`);
        }

        const plainSubscription: ISubscription = subscription.toJSON<ISubscription>();

        await this.cacheUtils.put(cacheKey, plainSubscription);

        return <ISubscription> this.validateOutput(plainSubscription);
    };

    /**
     * Gets all subscriptions with the specified options.
     *
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchAll(params: {}, options?: {}): Promise<IPaginatedResult<ISubscription>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "subscription_id"
        });

        let subscriptions: IPaginatedResult<ISubscription>;

        try
        {
            subscriptions = await PaginationUtils.paginate<Subscription, ISubscription>(Subscription, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all subscriptions with error:  ${error.message}`);
        }

        return <IPaginatedResult<ISubscription>> this.validateOutput(subscriptions, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Gets a subscription by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The subscription with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription retrieval fails.
     */
    public async fetchByCompanyId(body: Partial<IById>): Promise<ISubscription>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.SUBSCRIPTION}:company_${id}`;

        const cachedSubscription: ISubscription = await this.cacheUtils.get<ISubscription>(cacheKey);

        if (cachedSubscription)
        {
            return cachedSubscription;
        }

        let subscription: Subscription;

        try
        {
            subscription = await Subscription.findOne({ where: { company_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get subscription by company id with error:  ${error.message}`);
        }

        if (!subscription)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with location ID ${id} not found.`);
        }

        const plainSubscription: ISubscription = subscription.toJSON<ISubscription>();

        await this.cacheUtils.put(cacheKey, plainSubscription);

        return <ISubscription> this.validateOutput(plainSubscription);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param subscription - The subscription to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(subscription: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ISubscription | ISubscription[] | IPaginatedResult<ISubscription>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: SubscriptionDataValidator.outputValidate,
            [ValidationTypes.ALL]: SubscriptionDataValidator.outputArrayValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](subscription);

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
