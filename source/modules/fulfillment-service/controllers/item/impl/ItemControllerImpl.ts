import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { IServiceData, IVerifiedRequest } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { ItemController } from "@modules/fulfillment-service/controllers/item/ItemController";
import { InventoryServiceImpl } from "@modules/fulfillment-service/services/item/impl/InventoryServiceImpl";
import { ItemServiceImpl } from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import { InventoryService } from "@modules/fulfillment-service/services/item/InventoryService";
import { IFlattenedInventoryItem, IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { ItemService } from "@modules/fulfillment-service/services/item/ItemService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling item-related operations.
 * This class provides methods to create, delete, retrieve, and assign items.
 */
export class ItemControllerImpl implements ItemController
{
    /**
     * The singleton instance of `ItemController`.
     * @private
     */
    private static instance: ItemController;

    /**
     * The ItemService instance.
     * @private
     */
    private itemService: ItemService;

    /**
     * The InventoryService instance.
     * @private
     */
    private inventoryService: InventoryService;

    /**
     * Constructs a new ItemController instance.
     *
     * @param service - The ItemService instance to use for item operations.
     * @param inventoryService - The ItemService instance to use for item operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ItemService, inventoryService: InventoryService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ItemControllerImpl.getInstance() instead of new.");
        }

        this.itemService = service;
        this.inventoryService = inventoryService;
    }

    /**
     * Returns the singleton instance of ItemController.
     *
     * @returns The singleton instance of ItemController.
     */
    public static getInstance(): ItemController
    {
        if (!ItemControllerImpl.instance)
        {
            ItemControllerImpl.instance = new ItemControllerImpl(
                ItemServiceImpl.getInstance(),
                InventoryServiceImpl.getInstance(),
                Enforce
            );
        }

        return ItemControllerImpl.instance;
    }

    /**
     * Handles the creation of a new item.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let item: IItem;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            item = await this.itemService.create(req.body, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create item with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, item, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of an item.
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

            deleteBody = await this.itemService.delete(req.params, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles updating an item.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let item: IItem;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            item = await this.itemService.update({ ...req.body, ...req.params }, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update item with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, item);
    };

    /**
     * Handles retrieving an item by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let item: IItem;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            item = await this.itemService.fetchById(req.params, {}, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, item);
    };

    /**
     * Handles retrieving all items.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let items: IPaginatedResult<IItem>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            items = await this.itemService.fetchAll(req.query, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to get items with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, items, true);
    };

    /**
     * Handles retrieving all inventory items.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchInventoryHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let items: IPaginatedResult<IFlattenedInventoryItem>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            items = await this.inventoryService.fetchAll(req.query, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to get Inventory with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, items, true);
    };

    /**
     * Handles retrieving inventory items by ids.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchInventoryByIdsHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let items: IFlattenedInventoryItem;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            items = await this.inventoryService.fetchInventoryByIds(req.body, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to get inventory by ids with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, items);
    };

    /**
     * Handles the itemService response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the itemService operation.
     * @param pagination -Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<IItem>;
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
