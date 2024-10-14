import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { UserManagementService } from "../services/UserManagementService";
import { IUser } from "../services/io/IUser";
import { HttpError } from "../../../errors/HttpError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling user-related operations.
 * This class provides methods to create, delete, retrieve, and assign users.
 */
export class UserManagementController
{
    private static instance: UserManagementController;
    private service: UserManagementService;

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
            throw new Error("Error: Instantiation failed: Use UserManagementController.getInstance() instead of new.");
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
        if (!UserManagementController.instance)
        {
            UserManagementController.instance = new UserManagementController(UserManagementService.getInstance(), Enforce);
        }

        return UserManagementController.instance;
    }

    /**
     * Handles the creation of a new user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createUserHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.createUser(req.body);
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
    public deleteUserHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteUser(req.params);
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
     * Handles updating a user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateUserHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.updateUser({ ...req.body, ...req.params });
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
    public getUserByIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.getUserById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!user)
        {
            this.handleNotFound(res, req.params.id);

            return;
        }

        this.handleSuccessResponse(res, user);
    };

    /**
     * Handles retrieving all users.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getUsersHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let users: IUser[];

        try
        {
            users = await this.service.getUsers();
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
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the case when a user is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the user.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `User with id ${id} not found`);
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
