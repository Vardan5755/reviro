import { InstantiationError } from "@errors/InstantiationError";
import {
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    LocationMetricsController
} from "@modules/location-management-service/controllers/metrics/LocationMetricsController";
import {
    LocationMetricsManagementServiceImpl
} from "@modules/location-management-service/services/metrics/impl/LocationMetricsManagementServiceImpl";
import {
    LocationMetricsManagementService
} from "@modules/location-management-service/services/metrics/LocationMetricsManagementService";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";

/**
 * Controller class for handling locationMetrics metrics-related operations.
 * This class provides methods to create, delete, retrieve, and assign locationMetrics.
 */
export class LocationMetricsControllerImpl implements LocationMetricsController
{
    /**
     * The singleton instance of `LocationMetricsController`.
     *
     * @private
     */
    private static instance: LocationMetricsController;

    /**
     * The LocationMetricsManagementService instance to use for locationMetrics operations.
     *
     * @private
     */
    private service: LocationMetricsManagementService;

    /**
     * Constructs a new LocationMetricsController instance.
     *
     * @param service - The LocationMetricsManagementService instance to use for locationMetrics operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: LocationMetricsManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationMetricsController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of LocationMetricsController.
     *
     * @returns The singleton instance of LocationMetricsController.
     */
    public static getInstance(): LocationMetricsController
    {
        if (!LocationMetricsControllerImpl.instance)
        {
            LocationMetricsControllerImpl.instance = new LocationMetricsControllerImpl(LocationMetricsManagementServiceImpl.getInstance(), Enforce);
        }

        return LocationMetricsControllerImpl.instance;
    }

    /**
     * Handles retrieving a locationMetrics by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locationMetrics: ILocationMetrics;

        try
        {
            locationMetrics = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locationMetrics);
    };

    /**
     * Handles retrieving all locationMetrics.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public calculateCompanyMetricsHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let locationMetrics: ILocationMetrics;

        try
        {
            locationMetrics = await this.service.calculateCompanyMetrics({ ...req.params, ...req.query });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, locationMetrics);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination - A flag indicating whether to include pagination data.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const {
                data,
                pages
            } = outcome as IPaginatedResult<ILocationMetrics>;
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
