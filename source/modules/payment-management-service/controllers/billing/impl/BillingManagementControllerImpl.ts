import { InstantiationError } from "@errors/InstantiationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import {
    BillingManagementService
} from "../../../services/billing/BillingManagementService";
import {
    BillingManagementServiceImpl
} from "../../../services/billing/impl/BillingManagementServiceImpl";
import { IBilling } from "../../../services/io/IBilling";
import { BillingManagementController } from "../BillingManagementController";

/**
 * Controller class for handling billing-related operations.
 * This class provides methods to create, delete, retrieve, and assign billings.
 */
export class BillingManagementControllerImpl implements BillingManagementController
{
    /**
     * The singleton instance of BillingManagementController.
     * @private
     */
    private static instance: BillingManagementController;

    /**
     * The BillingManagementService instance to use for billing operations.
     * @private
     */
    private service: BillingManagementService;

    /**
     * Constructs a new BillingManagementController instance.
     *
     * @param service - The BillingManagementService instance to use for billing operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: BillingManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BillingManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of BillingManagementController.
     *
     * @returns The singleton instance of BillingManagementController.
     */
    public static getInstance(): BillingManagementController
    {
        if (!BillingManagementControllerImpl.instance)
        {
            BillingManagementControllerImpl.instance = new BillingManagementControllerImpl(BillingManagementServiceImpl.getInstance(), Enforce);
        }

        return BillingManagementControllerImpl.instance;
    }

    /**
     * Handles creating a billing.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let billing: IBilling;

        try
        {
            billing = await this.service.create(req.body);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, billing);
    };

    /**
     * Handles updating a billing.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let billing: IBilling;

        try
        {
            billing = await this.service.update({ ...req.params, ...req.body });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, billing);
    };

    /**
     * Handles delete a billing.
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
     * Handles retrieving a billing by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let billing: IBilling;

        try
        {
            billing = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, billing);
    };

    /**
     * Handles retrieving all billings.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public async fetchAllHandler(req: Request, res: Response, next: NextFunction): Promise<void>
    {
        let billings: IPaginatedResult<IBilling>;

        try
        {
            billings = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, billings);
    }

    /**
     * Handles retrieving a billing by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByLocationId: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let billing: IBilling;

        try
        {
            billing = await this.service.fetchByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, billing);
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
            const { data, pages } = outcome as IPaginatedResult<IBilling>;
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
