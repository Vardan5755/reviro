import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    IServiceData,
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    OrderController
} from "@modules/fulfillment-service/controllers/order/OrderController";
import {
    OrderServiceImpl
} from "@modules/fulfillment-service/services/order/impl/OrderServiceImpl";
import { IOrder } from "@modules/fulfillment-service/services/order/io/IOrder";
import {
    OrderService
} from "@modules/fulfillment-service/services/order/OrderService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling order-related operations.
 * This class provides methods to create, delete, retrieve, and assign orders.
 */
export class OrderControllerImpl implements OrderController
{
    /**
     * The singleton instance of `OrderController`.
     * @private
     */
    private static instance: OrderController;

    /**
     * The OrderService instance.
     * @private
     */
    private service: OrderService;

    /**
     * Constructs a new OrderController instance.
     *
     * @param service - The OrderService instance to use for order operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: OrderService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OrderControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of OrderController.
     *
     * @returns The singleton instance of OrderController.
     */
    public static getInstance(): OrderController
    {
        if (!OrderControllerImpl.instance)
        {
            OrderControllerImpl.instance = new OrderControllerImpl(OrderServiceImpl.getInstance(), Enforce);
        }

        return OrderControllerImpl.instance;
    }

    /**
     * Handles the creation of a new order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let order: IOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            order = await this.service.create(req.body, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, order, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of an order.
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
     * Handles updating an order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let order: IOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            order = await this.service.update({ ...req.body, ...req.params }, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update order with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, order);
    };

    /**
     * Handles retrieving an order by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let order: IOrder;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            order = await this.service.fetchById(req.params, null, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, order);
    };

    /**
     * Handles retrieving all orders.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let orders: IPaginatedResult<IOrder>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            orders = await this.service.fetchAll(req.query, null, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to get orders with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, orders, true);
    };

    /**
     * Handles sending an email with a ZIP file of orders.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public sendOrderZipEmailHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            await this.service.sendOrderZipEmail({ ...req.params, ...req.body });
        }
        catch (error)
        {
            logger.error(`Failed to get orders with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, {});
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
            const { data, pages } = outcome as IPaginatedResult<IOrder>;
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
