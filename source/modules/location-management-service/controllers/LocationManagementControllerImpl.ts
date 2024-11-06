import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import {
    LocationManagementServiceImpl
} from "../services/LocationManagementServiceImpl";
import { ILocation } from "../services/io/ILocation";
import {
    LocationManagementService
} from "../services/LocationManagementService";
import { LocationManagementController } from "./LocationManagementController";
import { InstantiationError } from "../../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling location-related operations.
 * This class provides methods to create, delete, retrieve, and assign locations.
 */
export class LocationManagementControllerImpl implements LocationManagementController
{
    /**
     * The singleton instance of LocationManagementController.
     * @private
     */
    private static instance: LocationManagementController;

    /**
     * The LocationManagementService instance to use for location operations.
     * @private
     */
    private readonly service: LocationManagementService;

    /**
     * Constructs a new LocationManagementController instance.
     *
     * @param service - The LocationManagementService instance to use for location operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: LocationManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of LocationManagementController.
     *
     * @returns The singleton instance of LocationManagementController.
     */
    public static getInstance(): LocationManagementController
    {
        if (!LocationManagementControllerImpl.instance)
        {
            LocationManagementControllerImpl.instance = new LocationManagementControllerImpl(LocationManagementServiceImpl.getInstance(), Enforce);
        }

        return LocationManagementControllerImpl.instance;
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
        let location: ILocation;

        try
        {
            location = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create location with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, location, HttpStatuses.HTTP_STATUS_CREATED);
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
     * Handles updating a location.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;

        try
        {
            location = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update location with error: ${error.message}`);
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
        let locations: ILocation[];

        try
        {
            locations = await this.service.fetchAll();
        }
        catch (error)
        {
            logger.error(`Failed to get Locations with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locations);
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
