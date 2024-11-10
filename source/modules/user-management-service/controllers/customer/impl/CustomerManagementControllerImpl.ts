import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerManagementService
} from "@modules/user-management-service/services/customer/CustomerManagementService";
import {
    CustomerManagementServiceImpl
} from "@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl";
import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import {
    CustomerManagementController
} from "source/modules/user-management-service/controllers/customer/CustomerManagementController";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling customer-related operations.
 * This class provides methods to create, delete, retrieve, and assign customers.
 */
export class CustomerManagementControllerImpl implements CustomerManagementController
{
    private static instance: CustomerManagementController;
    private readonly service: CustomerManagementService;

    /**
     * Constructs a new CustomerManagementController instance.
     *
     * @param service - The CustomerManagementService instance to use for customer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CustomerManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CustomerManagementController.
     *
     * @returns The singleton instance of CustomerManagementController.
     */
    public static getInstance(): CustomerManagementController
    {
        if (!CustomerManagementControllerImpl.instance)
        {
            CustomerManagementControllerImpl.instance = new CustomerManagementControllerImpl(CustomerManagementServiceImpl.getInstance(), Enforce);
        }

        return CustomerManagementControllerImpl.instance;
    }

    /**
     * Handles the creation of a new customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the customer onboarding.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public onboardHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.onboard(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to onboard customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a customer.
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
     * Handles updating a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving a customer by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving all customers.
     *
     * @param _req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (_req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customers: ICustomer[];

        try
        {
            customers = await this.service.fetchAll();
        }
        catch (error)
        {
            logger.error(`Failed to get customers with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customers);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
