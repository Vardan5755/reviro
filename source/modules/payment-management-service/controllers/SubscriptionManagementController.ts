import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
// import pino from "pino";
// import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { SubscriptionManagementService } from "../services/SubscriptionManagementService";
import { HttpError } from "../../../errors/HttpError";
import { ISubscription } from "../services/io/ISubscription";

// const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling subscription-related operations.
 * This class provides methods to create, delete, retrieve, and assign subscriptions.
 */
export class SubscriptionManagementController
{
    private static instance: SubscriptionManagementController;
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
            throw new Error("Error: Instantiation failed: Use SubscriptionManagementController.getInstance() instead of new.");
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
        if (!SubscriptionManagementController.instance)
        {
            SubscriptionManagementController.instance = new SubscriptionManagementController(SubscriptionManagementService.getInstance(), Enforce);
        }

        return SubscriptionManagementController.instance;
    }

    /**
     * Handles creating a subscription.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.createSubscription(req.body);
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
    public updateSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.updateSubscription({ ...req.params, ...req.body });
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
    public deleteSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteSubscription({ id: req.params.id });
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!deleteBody.deleteCount)
        {
            this.handleNotFound(res, deleteBody.id);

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
    public getSubscriptionById = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.getSubscriptionById(req.params.id);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!subscription)
        {
            this.handleNotFound(res, req.params.id);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles retrieving a subscription by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getSubscriptionByLocationId = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.getSubscriptionByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!subscription)
        {
            this.handleNotFound(res, req.params.id);

            return;
        }

        this.handleSuccessResponse(res, subscription);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the case when a subscription is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the subscription.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Subscription with id ${id} not found`);
        new ServiceResponse(res, false)
            .setStatus(HttpStatuses.HTTP_STATUS_NOT_FOUND)
            .setOutcome(httpError)
            .send();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
