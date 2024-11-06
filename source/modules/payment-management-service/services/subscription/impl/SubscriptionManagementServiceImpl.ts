import { ValidationResult } from "joi";
import {
    SubscriptionDataValidator
} from "../validator/SubscriptionDataValidator";
import { ValidationError } from "../../../../../errors/ValidationError";
import { ServerError } from "../../../../../errors/ServerError";
import { ISubscription } from "../../io/ISubscription";
import Subscription from "../../../../../config/db/models/Subscription";
import {
    SubscriptionManagementService
} from "../SubscriptionManagementService";
import { FindOptions } from "sequelize";
import { InstantiationError } from "../../../../../errors/InstantiationError";

/**
 * Service class for managing subscriptions.
 */
export class SubscriptionManagementServiceImpl implements SubscriptionManagementService
{
    /**
     * Singleton instance of SubscriptionManagementRouter.
     * @private
     */
    private static instance: SubscriptionManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of SubscriptionManagementRouter.
     *
     * @returns The singleton instance of SubscriptionManagementRouter.
     */
    public static getInstance(): SubscriptionManagementService
    {
        if (!SubscriptionManagementServiceImpl.instance)
        {
            SubscriptionManagementServiceImpl.instance = new SubscriptionManagementServiceImpl(Enforce);
        }

        return SubscriptionManagementServiceImpl.instance;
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
    public async create(body: {}, options: FindOptions = {}): Promise<ISubscription>
    {
        const validation: ValidationResult = SubscriptionDataValidator.validateCreateSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Subscription;

        try
        {
            subscription = await Subscription.create(validation.value, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create subscription with error:  ${error.message}`);
        }

        return <ISubscription> this.validateOutput(subscription.dataValues);
    };

    /**
     * update a subscription.
     *
     * @param body - The request body containing subscription data.
     * @returns The update subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create subscription fails.
     */
    public async update(body: {}): Promise<ISubscription>
    {
        const validation: ValidationResult = SubscriptionDataValidator.validateUpdateSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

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

        return <ISubscription> this.validateOutput(updatedSubscription.dataValues);
    };

    /**
     * delete a subscription.
     *
     * @param body - The request body containing subscription id.
     * @returns The delete subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create subscription fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = SubscriptionDataValidator.validateDeleteSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Subscription.destroy({ where: { subscription_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create subscription with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Gets a subscription by ID.
     *
     * @param body - The request body containing location ID.
     * @returns The subscription with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription retrieval fails.
     */
    public async fetchById(body: {}): Promise<ISubscription>
    {
        const validation: ValidationResult = SubscriptionDataValidator.validateGetSubscriptionByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Subscription;

        try
        {
            subscription = await Subscription.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get subscription by id with error:  ${error.message}`);
        }

        if (!subscription)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with ID ${validation.value.id} not found.`);
        }

        return <ISubscription> this.validateOutput(subscription.dataValues);
    };

    /**
     * Gets all subscriptions with the specified options.
     *
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchAll(options?: {}): Promise<ISubscription[]>
    {
        let subscriptions: Subscription[];

        try
        {
            subscriptions = await Subscription.findAll(options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all subscriptions with error:  ${error.message}`);
        }

        const subscriptionsList: ISubscription[] = [];

        for (let customer of subscriptions)
        {
            subscriptionsList.push(customer.get({ plain: true }));
        }

        return <ISubscription[]> this.validateOutput(subscriptionsList);
    }

    /**
     * Gets a subscription by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The subscription with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription retrieval fails.
     */
    public async fetchByLocationId(body: {}): Promise<ISubscription>
    {
        const validation: ValidationResult = SubscriptionDataValidator.validateGetSubscriptionByLocationIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Subscription;

        try
        {
            subscription = await Subscription.findOne({ where: { location_id: validation.value.location_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get subscription by location id with error:  ${error.message}`);
        }

        if (!subscription)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Subscription with location ID ${validation.value.location_id} not found.`);
        }

        return <ISubscription> this.validateOutput(subscription.dataValues);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param subscription
     */
    public validateOutput(subscription: ISubscription | ISubscription[]): ISubscription | ISubscription[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(subscription):
                outputValidation = SubscriptionDataValidator.outputArrayValidate(<Array<ISubscription>>subscription);
                break;
            default:
                outputValidation = SubscriptionDataValidator.outputValidate(subscription);
                break;
        }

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
