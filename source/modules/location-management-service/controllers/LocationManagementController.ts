import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { LocationManagementService } from "../services/LocationManagementService";
import { HttpError } from "../../../errors/HttpError";
import { ILocation } from "../services/io/ILocation";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling location-related operations.
 * This class provides methods to create, delete, retrieve, and assign locations.
 */
export class LocationManagementController
{
    private static instance: LocationManagementController;
    private service: LocationManagementService;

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
            throw new Error("Error: Instantiation failed: Use LocationManagementController.getInstance() instead of new.");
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
        if (!LocationManagementController.instance)
        {
            LocationManagementController.instance = new LocationManagementController(LocationManagementService.getInstance(), Enforce);
        }

        return LocationManagementController.instance;
    }

    /**
     * Handles the creation of a new location.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createLocationHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;

        try
        {
            location = await this.service.createLocation(req.body);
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
    public deleteLocationHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteLocation(req.params);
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
     * Handles updating a location.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateLocationHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;

        try
        {
            location = await this.service.updateLocation({ ...req.body, ...req.params });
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
    public getLocationByIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let location: ILocation;

        try
        {
            location = await this.service.getLocationById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!location)
        {
            this.handleNotFound(res, req.params.id);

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
    public getLocationHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locations: ILocation[];

        try
        {
            locations = await this.service.getLocations();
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
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the case when a location is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the location.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Location with id ${id} not found`);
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
