import { InstantiationError } from "@errors/InstantiationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { IShipping } from "../../../services/io/IShipping";
import {
    ShippingManagementServiceImpl
} from "../../../services/shipping/impl/ShippingManagementServiceImpl";
import {
    ShippingManagementService
} from "../../../services/shipping/ShippingManagementService";
import { ShippingManagementController } from "../ShippingManagementController";

/**
 * Controller class for handling shipping-related operations.
 * This class provides methods to create, delete, retrieve, and assign shippings.
 */
export class ShippingManagementControllerImpl implements ShippingManagementController
{
    /**
     * The singleton instance of ShippingManagementController.
     * @private
     */
    private static instance: ShippingManagementController;

    /**
     * The ShippingManagementService instance to use for shipping operations.
     * @private
     */
    private service: ShippingManagementService;

    /**
     * Constructs a new ShippingManagementController instance.
     *
     * @param service - The ShippingManagementService instance to use for shipping operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ShippingManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ShippingManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ShippingManagementController.
     *
     * @returns The singleton instance of ShippingManagementController.
     */
    public static getInstance(): ShippingManagementController
    {
        if (!ShippingManagementControllerImpl.instance)
        {
            ShippingManagementControllerImpl.instance = new ShippingManagementControllerImpl(ShippingManagementServiceImpl.getInstance(), Enforce);
        }

        return ShippingManagementControllerImpl.instance;
    }

    /**
     * Handles creating a shipping.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let shipping: IShipping;

        try
        {
            shipping = await this.service.create(req.body);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, shipping);
    };

    /**
     * Handles updating a shipping.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let shipping: IShipping;

        try
        {
            shipping = await this.service.update({ ...req.params, ...req.body });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, shipping);
    };

    /**
     * Handles delete a shipping.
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
     * Handles retrieving a shipping by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let shipping: IShipping;

        try
        {
            shipping = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, shipping);
    };

    /**
     * Handles retrieving all shippings.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public async fetchAllHandler(req: Request, res: Response, next: NextFunction): Promise<void>
    {
        let shippings: IPaginatedResult<IShipping>;

        try
        {
            shippings = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, shippings);
    }

    /**
     * Handles retrieving a shipping by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByLocationId: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let shipping: IShipping;

        try
        {
            shipping = await this.service.fetchByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, shipping);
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
            const { data, pages } = outcome as IPaginatedResult<IShipping>;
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
