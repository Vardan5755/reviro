import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerController
} from "@modules/user-service/controllers/reviewer/ReviewerController";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    ReviewerServiceImpl
} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import {
    ReviewerService
} from "@modules/user-service/services/reviewer/ReviewerService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling reviewer-related operations.
 * This class provides methods to create, delete, retrieve, and assign reviewers.
 */
export class ReviewerControllerImpl implements ReviewerController
{
    private static instance: ReviewerController;
    private readonly service: ReviewerService;

    /**
     * Constructs a new ReviewerController instance.
     *
     * @param service - The ReviewerService instance to use for reviewer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ReviewerService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ReviewerController.
     *
     * @returns The singleton instance of ReviewerController.
     */
    public static getInstance(): ReviewerController
    {
        if (!ReviewerControllerImpl.instance)
        {
            ReviewerControllerImpl.instance = new ReviewerControllerImpl(ReviewerServiceImpl.getInstance(), Enforce);
        }

        return ReviewerControllerImpl.instance;
    }

    /**
     * Handles the creation of a new reviewer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviewer: IReviewer;

        try
        {
            reviewer = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create reviewer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviewer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a reviewer.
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
     * Handles updating a reviewer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviewer: IReviewer;

        try
        {
            reviewer = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update reviewer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviewer);
    };

    /**
     * Handles retrieving a reviewer by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviewer: IReviewer;

        try
        {
            reviewer = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviewer);
    };

    /**
     * Handles retrieving all reviewers.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let reviewers: IPaginatedResult<IReviewer>;

        try
        {
            reviewers = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get reviewers with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviewers, true);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination - Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<IReviewer>;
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
