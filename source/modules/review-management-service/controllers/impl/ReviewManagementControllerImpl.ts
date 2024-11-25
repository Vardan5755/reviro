import { InstantiationError } from "@errors/InstantiationError";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import {
    ReviewManagementServiceImpl
} from "../../services/impl/ReviewManagementServiceImpl";
import { IReview } from "../../services/io/IReview";
import {
    ReviewManagementService
} from "../../services/ReviewManagementService";
import { ReviewManagementController } from "../ReviewManagementController";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling review-related operations.
 * This class provides methods to create, delete, retrieve, and assign reviews.
 */
export class ReviewManagementControllerImpl implements ReviewManagementController
{
    private static instance: ReviewManagementController;
    private readonly service: ReviewManagementService;

    /**
     * Constructs a new ReviewManagementController instance.
     *
     * @param service - The ReviewManagementService instance to use for review operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ReviewManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ReviewManagementController.
     *
     * @returns The singleton instance of ReviewManagementController.
     */
    public static getInstance(): ReviewManagementController
    {
        if (!ReviewManagementControllerImpl.instance)
        {
            ReviewManagementControllerImpl.instance = new ReviewManagementControllerImpl(ReviewManagementServiceImpl.getInstance(), Enforce);
        }

        return ReviewManagementControllerImpl.instance;
    }

    /**
     * Handles the creation of a new review.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create review with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, review, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a review.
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
     * Handles updating a review.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update review with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, review);
    };

    /**
     * Handles retrieving a review by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, review);
    };

    /**
     * Handles retrieving all reviews.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviews: IPaginatedResult<IReview>;

        try
        {
            reviews = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get Reviews with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviews, true);
    };

    /**
     * Handles synchronizing place details.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public syncPlaceDetailsHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviews: IReview[];

        try
        {
            reviews = await this.service.syncPlaceDetails();
        }
        catch (error)
        {
            logger.error(`Failed to get Reviews with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviews);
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
            const { data, pages } = outcome as IPaginatedResult<IReview>;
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
