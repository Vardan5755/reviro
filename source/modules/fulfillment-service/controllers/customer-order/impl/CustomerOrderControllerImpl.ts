import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { IServiceData, IVerifiedRequest } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { CustomerOrderController } from "@modules/fulfillment-service/controllers/customer-order/CustomerOrderController";
import { CustomerOrderService } from "@modules/fulfillment-service/services/customer-order/CustomerOrderService";
import {
    CustomerOrderServiceImpl
} from "@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl";
import { ICustomerOrder } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling customer-order-related operations.
 * This class provides methods to create, delete, retrieve, and assign customer-orders.
 */
export class CustomerOrderControllerImpl implements CustomerOrderController
{
    /**
     * The singleton instance of `CustomerOrderController`.
     * @private
     */
    private static instance: CustomerOrderController;

    /**
     * The CustomerOrderService instance.
     * @private
     */
    private service: CustomerOrderService;

    /**
     * Constructs a new CustomerOrderController instance.
     *
     * @param service - The CustomerOrderService instance to use for customer-order operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CustomerOrderService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerOrderControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CustomerOrderController.
     *
     * @returns The singleton instance of CustomerOrderController.
     */
    public static getInstance(): CustomerOrderController
    {
        if (!CustomerOrderControllerImpl.instance)
        {
            CustomerOrderControllerImpl.instance = new CustomerOrderControllerImpl(CustomerOrderServiceImpl.getInstance(), Enforce);
        }

        return CustomerOrderControllerImpl.instance;
    }

    /**
     * Handles the creation of a new customer-order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrder: ICustomerOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;
            customerOrder = await this.service.create(req.body, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create customer order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrder, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a customer-order.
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
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            deleteBody = await this.service.delete(req.params, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles updating a customer-order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrder: ICustomerOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            customerOrder = await this.service.update({ ...req.body, ...req.params }, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update customer order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrder);
    };

    /**
     * Handles updating the statuses of multiple customer-orders in a batch.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateStatusesBatchHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrder: ICustomerOrder[];

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            customerOrder = await this.service.updateStatusesBatch({ ...req.body, ...req.params }, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update customer order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrder);
    };

    /**
     * Handles assigning batches to a customer-order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public assignBatchesToCustomerOrderHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrder: ICustomerOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            customerOrder = await this.service.assignBatchesToCustomerOrder({ ...req.body, ...req.params }, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to assign qrs to customer order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrder);
    };

    /**
     * Handles retrieving a customer-order by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrder: ICustomerOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            customerOrder = await this.service.fetchById(req.params, {}, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrder);
    };

    /**
     * Handles retrieving all customer-orders.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customerOrders: IPaginatedResult<ICustomerOrder>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            customerOrders = await this.service.fetchAll(req.query, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to get customer orders with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customerOrders, true);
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
            const { data, pages } = outcome as IPaginatedResult<ICustomerOrder>;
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
