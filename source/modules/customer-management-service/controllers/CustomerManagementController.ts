import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { CustomerManagementService } from "../services/CustomerManagementService";
import { ICustomer } from "../services/io/ICustomer";
import { HttpError } from "../../../errors/HttpError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling customer-related operations.
 * This class provides methods to create, delete, retrieve, and assign customers.
 */
export class CustomerManagementController
{
    private static instance: CustomerManagementController;
    private service: CustomerManagementService;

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
            throw new Error("Error: Instantiation failed: Use CustomerManagementController.getInstance() instead of new.");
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
        if (!CustomerManagementController.instance)
        {
            CustomerManagementController.instance = new CustomerManagementController(CustomerManagementService.getInstance(), Enforce);
        }

        return CustomerManagementController.instance;
    }

    /**
     * Handles the creation of a new customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createCustomerHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.createCustomer(req.body);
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
    public onboardCustomerHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.onboardCustomer(req.body);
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
    public deleteCustomerHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteCustomer(req.params);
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
     * Handles updating a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateCustomerHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.updateCustomer({ ...req.body, ...req.params });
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
    public getCustomerByIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.getCustomerById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!customer)
        {
            this.handleNotFound(res, req.params.id);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving all customers.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getCustomersHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customers: ICustomer[];

        try
        {
            customers = await this.service.getCustomers();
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
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the case when a customer is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the customer.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Customer with id ${id} not found`);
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
