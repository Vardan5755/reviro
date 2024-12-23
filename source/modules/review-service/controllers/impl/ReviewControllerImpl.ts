import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewController
} from "@modules/review-service/controllers/ReviewController";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { IReview } from "../../services/io/IReview";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling review-related operations.
 * This class provides methods to create, delete, retrieve, and assign reviews.
 */
export class ReviewControllerImpl implements ReviewController
{
    /**
     * The singleton instance of `ReviewController`.
     * @private
     */
    private static instance: ReviewController;

    /**
     * The ReviewService instance.
     * @private
     */
    private readonly service: ReviewService;

    /**
     * Constructs a new ReviewController instance.
     *
     * @param service - The ReviewService instance to use for review operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ReviewService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ReviewController.
     *
     * @returns The singleton instance of ReviewController.
     */
    public static getInstance(): ReviewController
    {
        if (!ReviewControllerImpl.instance)
        {
            ReviewControllerImpl.instance = new ReviewControllerImpl(ReviewServiceImpl.getInstance(), Enforce);
        }

        return ReviewControllerImpl.instance;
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
     * Handles retrieving reviews by Heroboard ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByHeroboardIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviews: IPaginatedResult<IReview>;

        try
        {
            reviews = await this.service.fetchByHeroboardId({ ...req.params, ...req.query });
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
