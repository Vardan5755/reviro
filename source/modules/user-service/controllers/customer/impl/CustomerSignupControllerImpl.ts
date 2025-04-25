import { InstantiationError } from "@errors/InstantiationError";
import { CustomerSignupController } from "@modules/user-service/controllers/customer/CustomerSignupController";
import { CustomerSignupService } from "@modules/user-service/services/customer/CustomerSignupService";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { CustomerSignupServiceImpl } from "@modules/user-service/services/customer/impl/CustomerSignupServiceImpl";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling customer-related operations.
 * This class provides methods to create, delete, retrieve, and assign customers.
 */
export class CustomerSignupControllerImpl implements CustomerSignupController
{
    /**
     * Singleton instance of CustomerSignupController.
     *
     * @private
     */
    private static instance: CustomerSignupController;

    /**
     * The CustomerSignupService instance to use for customer operations.
     * @private
     */
    private readonly service: CustomerSignupService;

    /**
     * Constructs a new CustomerSignupController instance.
     *
     * @param service - The CustomerSignupService instance to use for customer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CustomerSignupService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerSignupController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CustomerSignupController.
     *
     * @returns The singleton instance of CustomerSignupController.
     */
    public static getInstance(): CustomerSignupController
    {
        if (!CustomerSignupControllerImpl.instance)
        {
            CustomerSignupControllerImpl.instance = new CustomerSignupControllerImpl(CustomerSignupServiceImpl.getInstance(), Enforce);
        }

        return CustomerSignupControllerImpl.instance;
    }

    /**
     * Handles the creation of a new customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public signupHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.signup(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to signup customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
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
            const { data, pages } = outcome as IPaginatedResult<ICustomer>;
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
