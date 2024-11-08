import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerManagementController
} from "@modules/user-management-service/controllers/reviewer/ReviewerManagementController";
import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import {
    ReviewerManagementService
} from "@modules/user-management-service/services/reviewer/ReviewerManagementService";
import { CustomRequest } from "@utils/http/CustomRequest";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling reviewer-related operations.
 * This class provides methods to create, delete, retrieve, and assign reviewers.
 */
export class ReviewerManagementControllerImpl implements ReviewerManagementController
{
    private static instance: ReviewerManagementController;
    private readonly service: ReviewerManagementService;

    /**
     * Constructs a new ReviewerManagementController instance.
     *
     * @param service - The ReviewerManagementService instance to use for reviewer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ReviewerManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ReviewerManagementController.
     *
     * @returns The singleton instance of ReviewerManagementController.
     */
    public static getInstance(): ReviewerManagementController
    {
        if (!ReviewerManagementControllerImpl.instance)
        {
            ReviewerManagementControllerImpl.instance = new ReviewerManagementControllerImpl(ReviewerManagementServiceImpl.getInstance(), Enforce);
        }

        return ReviewerManagementControllerImpl.instance;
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

        this.handleSuccessResponse(res, reviewer, HttpStatuses.HTTP_STATUS_CREATED);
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
     * Handles retrieving the profile of the currently authenticated reviewer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchProfileHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        if (!req.service_data?.verified_user)
        {
            const reviewer_id: string = req.authorize_data.verified_user_id;

            if (!reviewer_id)
            {
                next(new HttpError(HttpError.NOT_FOUND, "Reviewer ID not found in request."));

                return;
            }

            try
            {
                req.service_data.verified_user = await this.service.fetchById({ id: reviewer_id });
            }
            catch (error)
            {
                next(error);

                return;
            }
        }

        this.handleSuccessResponse(res, req.service_data.verified_user);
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
        let reviewers: IReviewer[];

        try
        {
            reviewers = await this.service.fetchAll();
        }
        catch (error)
        {
            logger.error(`Failed to get reviewers with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, reviewers);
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
