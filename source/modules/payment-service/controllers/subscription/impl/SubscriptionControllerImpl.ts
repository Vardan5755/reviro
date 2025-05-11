import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { SubscriptionController } from "@modules/payment-service/controllers/subscription/SubscriptionController";
import { SubscriptionServiceImpl } from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import { SubscriptionService } from "@modules/payment-service/services/subscription/SubscriptionService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { ISubscription } from "../../../services/io/ISubscription";

/**
 * Controller class for handling subscription-related operations.
 * This class provides methods to create, delete, retrieve, and assign subscriptions.
 */
export class SubscriptionControllerImpl implements SubscriptionController
{
    /**
     * The singleton instance of SubscriptionController.
     * @private
     */
    private static instance: SubscriptionController;

    /**
     * The SubscriptionService instance to use for subscription operations.
     * @private
     */
    private service: SubscriptionService;

    /**
     * Constructs a new SubscriptionController instance.
     *
     * @param service - The SubscriptionService instance to use for subscription operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: SubscriptionService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of SubscriptionController.
     *
     * @returns The singleton instance of SubscriptionController.
     */
    public static getInstance(): SubscriptionController
    {
        if (!SubscriptionControllerImpl.instance)
        {
            SubscriptionControllerImpl.instance = new SubscriptionControllerImpl(SubscriptionServiceImpl.getInstance(), Enforce);
        }

        return SubscriptionControllerImpl.instance;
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
        let deleteBody: IDeleteBody;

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
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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
    };

    /**
     * Handles retrieving a subscription by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByCompanyIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: ISubscription;

        try
        {
            subscription = await this.service.fetchByCompanyId(req.params);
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
