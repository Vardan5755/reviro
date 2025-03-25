import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    RegionController
} from "@modules/region-service/controllers/RegionController";
import {
    RegionServiceImpl
} from "@modules/region-service/services/impl/RegionServiceImpl";
import { IRegion } from "@modules/region-service/services/io/IRegion";
import { RegionService } from "@modules/region-service/services/RegionService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling region-related operations.
 * This class provides methods to create, delete, retrieve, and assign regions.
 */
export class RegionControllerImpl implements RegionController
{
    /**
     * The singleton instance of `RegionController`.
     * @private
     */
    private static instance: RegionController;

    /**
     * The RegionService instance.
     * @private
     */
    private service: RegionService;

    /**
     * Constructs a new RegionController instance.
     *
     * @param service - The RegionService instance to use for region operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: RegionService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RegionControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of RegionController.
     *
     * @returns The singleton instance of RegionController.
     */
    public static getInstance(): RegionController
    {
        if (!RegionControllerImpl.instance)
        {
            RegionControllerImpl.instance = new RegionControllerImpl(RegionServiceImpl.getInstance(), Enforce);
        }

        return RegionControllerImpl.instance;
    }

    /**
     * Handles the creation of a new region.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let region: IRegion;

        try
        {
            region = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create region with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, region, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a region.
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
     * Handles updating a region.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let region: IRegion;

        try
        {
            region = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update region with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, region);
    };

    /**
     * Handles retrieving a region by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let region: IRegion;

        try
        {
            region = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, region);
    };

    /**
     * Handles retrieving all regions.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let regions: IPaginatedResult<IRegion>;

        try
        {
            regions = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get regions with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, regions, true);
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
            const { data, pages } = outcome as IPaginatedResult<IRegion>;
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
