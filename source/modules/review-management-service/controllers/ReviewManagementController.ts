import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { ReviewManagementService } from "../services/ReviewManagementService";
import { HttpError } from "../../../errors/HttpError";
import { IReview } from "../services/io/IReview";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling review-related operations.
 * This class provides methods to create, delete, retrieve, and assign reviews.
 */
export class ReviewManagementController
{
    private static instance: ReviewManagementController;
    private service: ReviewManagementService;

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
            throw new Error("Error: Instantiation failed: Use ReviewManagementController.getInstance() instead of new.");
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
        if (!ReviewManagementController.instance)
        {
            ReviewManagementController.instance = new ReviewManagementController(ReviewManagementService.getInstance(), Enforce);
        }

        return ReviewManagementController.instance;
    }

    /**
     * Handles the creation of a new review.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createReviewHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.createReview(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create review with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, review, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a review.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteReviewHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteReview(req.params);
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
     * Handles updating a review.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateReviewHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.updateReview({ ...req.body, ...req.params });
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
    public getReviewByIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let review: IReview;

        try
        {
            review = await this.service.getReviewById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!review)
        {
            this.handleNotFound(res, req.params.id);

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
    public getReviewHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviews: IReview[];

        try
        {
            reviews = await this.service.getReviews();
        }
        catch (error)
        {
            logger.error(`Failed to get Reviews with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviews);
    };

    public syncPlaceDetailsHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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
     * Handles the case when a review is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the review.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Review with id ${id} not found`);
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
