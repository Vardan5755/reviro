import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import {
    UserManagementService
} from "@modules/user-management-service/services/user/UserManagementService";
import { CustomRequest } from "@utils/http/CustomRequest";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import {
    UserManagementController
} from "source/modules/user-management-service/controllers/user/UserManagementController";
import {
    IUser
} from "source/modules/user-management-service/services/io/IUser";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling user-related operations.
 * This class provides methods to create, delete, retrieve, and assign users.
 */
export class UserManagementControllerImpl implements UserManagementController
{
    private static instance: UserManagementController;
    private readonly service: UserManagementService;

    /**
     * Constructs a new UserManagementController instance.
     *
     * @param service - The UserManagementService instance to use for user operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: UserManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of UserManagementController.
     *
     * @returns The singleton instance of UserManagementController.
     */
    public static getInstance(): UserManagementController
    {
        if (!UserManagementControllerImpl.instance)
        {
            UserManagementControllerImpl.instance = new UserManagementControllerImpl(UserManagementServiceImpl.getInstance(), Enforce);
        }

        return UserManagementControllerImpl.instance;
    }

    /**
     * Handles the creation of a new user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create user with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, user, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a user.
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
     * Handles updating a user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update user with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, user);
    };

    /**
     * Handles retrieving a user by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, user);
    };

    /**
     * Handles retrieving the profile of the currently authenticated user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchProfileHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        if (!req.service_data?.verified_user)
        {
            const user_id: string = req.authorize_data.verified_user_id;

            if (!user_id)
            {
                next(new HttpError(HttpError.NOT_FOUND, "User ID not found in request."));

                return;
            }

            try
            {
                req.service_data.verified_user = await this.service.fetchById({ id: user_id });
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
     * Handles retrieving all users.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let users: IUser[];

        try
        {
            users = await this.service.fetchAll();
        }
        catch (error)
        {
            logger.error(`Failed to get users with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, users);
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
