import { InstantiationError } from "@errors/InstantiationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { ISubscription } from "../../../services/io/ISubscription";
import {
    SubscriptionManagementServiceImpl
} from "../../../services/subscription/impl/SubscriptionManagementServiceImpl";
import {
    SubscriptionManagementService
} from "../../../services/subscription/SubscriptionManagementService";
import {
    SubscriptionManagementController
} from "../SubscriptionManagementController";

/**
 * Controller class for handling subscription-related operations.
 * This class provides methods to create, delete, retrieve, and assign subscriptions.
 */
export class SubscriptionManagementControllerImpl implements SubscriptionManagementController
{
    /**
     * The singleton instance of SubscriptionManagementController.
     * @private
     */
    private static instance: SubscriptionManagementController;

    /**
     * The SubscriptionManagementService instance to use for subscription operations.
     * @private
     */
    private service: SubscriptionManagementService;

    /**
     * Constructs a new SubscriptionManagementController instance.
     *
     * @param service - The SubscriptionManagementService instance to use for subscription operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: SubscriptionManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of SubscriptionManagementController.
     *
     * @returns The singleton instance of SubscriptionManagementController.
     */
    public static getInstance(): SubscriptionManagementController
    {
        if (!SubscriptionManagementControllerImpl.instance)
        {
            SubscriptionManagementControllerImpl.instance = new SubscriptionManagementControllerImpl(SubscriptionManagementServiceImpl.getInstance(), Enforce);
        }

        return SubscriptionManagementControllerImpl.instance;
    }

    /**
     * Handles creating a subscription.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.create(req.body);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles updating a subscription.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.update({ ...req.params, ...req.body });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles delete a subscription.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.delete(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles retrieving a subscription by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles retrieving all subscriptions.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public async fetchAllHandler(req: Request, res: Response, next: NextFunction): Promise<void>
    {
        let subscriptions: IPaginatedResult<ISubscription>;

        try
        {
            subscriptions = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscriptions);
    }

    /**
     * Handles retrieving a subscription by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByLocationId: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.fetchByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination -Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<ISubscription>;
            serviceResponse.setOutcome(data, pages);
        }
        else
        {
            serviceResponse.setOutcome(outcome);
        }

        serviceResponse.send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
