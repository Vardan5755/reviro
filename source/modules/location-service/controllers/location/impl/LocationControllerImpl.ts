import { IDeleteBody, IOldestDate } from "@common/io/ICustomService";
import { PostgresManager } from "@config/db/PostgresManager";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationController
} from "@modules/location-service/controllers/location/LocationController";
<<<<<<< source/modules/location-service/controllers/location/impl/LocationControllerImpl.ts
import {ILocation} from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    LocationService
} from "@modules/location-service/services/location/LocationService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling location-related operations.
 * This class provides methods to create, delete, retrieve, and assign locations.
 */
export class LocationControllerImpl implements LocationController
{
    /**
     * The singleton instance of LocationController.
     * @private
     */
    private static instance: LocationController;

    /**
     * The LocationController instance to use for location operations.
     * @private
     */
    private readonly service: LocationService;

    /**
     * Constructs a new LocationController instance.
     *
     * @param service - The LocationController instance to use for location operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: LocationService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of LocationController.
     *
     * @returns The singleton instance of LocationController.
     */
    public static getInstance(): LocationController
    {
        if (!LocationControllerImpl.instance)
        {
            LocationControllerImpl.instance = new LocationControllerImpl(LocationServiceImpl.getInstance(), Enforce);
        }

        return LocationControllerImpl.instance;
    }

    /**
     * Handles the creation of a new location.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locations: ILocation[];

        try
        {
            locations = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create location with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locations, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the creation of a new location self.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createSelfHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locations: ILocation[];

        try
        {
            locations = await this.service.createSelf(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create location self with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locations, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a location.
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
     * Handles updating a location.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;
        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            location = await this.service.update({ ...req.body, ...req.params }, { transaction });
            await transaction.commit();
        }
        catch (error)
        {
            logger.error(`Failed to update location with error: ${error.message}`);
            await transaction.rollback();
            next(error);

            return;
        }

        this.handleSuccessResponse(res, location);
    };

    /**
     * Handles retrieving a location by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;

        try
        {
            location = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, location);
    };

    /**
     * Handles retrieving all locations.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locations: IPaginatedResult<ILocation>;

        try
        {
            locations = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get Locations with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locations, true);
    };

    /**
     * Handles retrieving a location oldest review by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */

    public fetchOldestReviewDateByLocationIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let oldestDate: IOldestDate;

        try
        {
            oldestDate = await this.service.fetchOldestReviewDateByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, oldestDate);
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
            const { data, pages } = outcome as IPaginatedResult<ILocation>;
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
