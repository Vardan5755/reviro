import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    IServiceData,
    IUserProfile,
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { UserController } from "@modules/user-service/controllers/user/UserController";
import { IUser } from "@modules/user-service/services/io/IUser";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { UserService } from "@modules/user-service/services/user/UserService";
import { AuthUtils } from "@utils/auth/AuthUtils";
import { CustomRequest } from "@utils/http/CustomRequest";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling user-related operations.
 * This class provides methods to create, delete, retrieve, and assign users.
 */
export class UserControllerImpl implements UserController
{
    /**
     * The singleton instance of UserController.
     * @private
     */
    private static instance: UserController;

    /**
     * The UserService instance to use for user operations.
     * @private
     */
    private readonly service: UserService;

    /**
     * Constructs a new UserController instance.
     *
     * @param service - The UserService instance to use for user operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: UserService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of UserController.
     *
     * @returns The singleton instance of UserController.
     */
    public static getInstance(): UserController
    {
        if (!UserControllerImpl.instance)
        {
            UserControllerImpl.instance = new UserControllerImpl(UserServiceImpl.getInstance(), Enforce);
        }

        return UserControllerImpl.instance;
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
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;
            user = await this.service.create(req.body, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create user with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, user, false, HttpStatuses.HTTP_STATUS_CREATED);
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
        let deleteBody: IDeleteBody;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;
            deleteBody = await this.service.delete(req.params, service_data);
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
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            user = await this.service.update({ ...req.body, ...req.params }, {}, service_data);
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
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            user = await this.service.fetchById(req.params, {}, service_data);
        }
        catch (error)
        {
            next(error);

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
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let users: IPaginatedResult<IUser>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            users = <IPaginatedResult<IUser>> await this.service.fetchAll(req.query, {}, service_data);

            const user: IUserProfile = service_data.verified_user;
            users.data = AuthUtils.filterRestrictedData<IUser>(
                users.data,
                user,
                (): IUser[] => users.data.filter((item: IUser): boolean => item.is_editable !== false)
            );
        }
        catch (error)
        {
            logger.error(`Failed to get users with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, users, true);
    };

    /**
     * Handles resending the onboarding email to a user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public resendOnboardingEmailHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        let user: IUser;

        try
        {
            user = await this.service.resendOnboardingEmail(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, user);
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
            const { data, pages } = outcome as IPaginatedResult<IUser>;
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
