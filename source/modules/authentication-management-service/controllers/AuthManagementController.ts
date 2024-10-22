import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { UserManagementService } from "../../user-management-service/services/UserManagementService";
import { IUser } from "../../user-management-service/services/io/IUser";
import { CustomError } from "../../../errors/CustomError";
import { JWT } from "../../../utils/jwt/JWT";
import { CustomerManagementService } from "../../customer-management-service/services/CustomerManagementService";
import { ICustomer } from "../../customer-management-service/services/io/ICustomer";
import { JwtPayload } from "jsonwebtoken";
import { HttpError } from "../../../errors/HttpError";
import Config from "../../../config/system-config/Config";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class AuthManagementController
{
    private static instance: AuthManagementController;
    private userService: UserManagementService;
    private customerService: CustomerManagementService;

    /**
     * Constructs a new AuthManagementController instance.
     *
     * @param userService - The UserManagementService instance to use for user operations.
     * @param customerService - The CustomerManagementService instance to use for customer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(userService: UserManagementService, customerService: CustomerManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use AuthManagementController.getInstance() instead of new.");
        }

        this.userService = userService;
        this.customerService = customerService;
    }

    /**
     * Returns the singleton instance of AuthManagementController.
     *
     * @returns The singleton instance of AuthManagementController.
     */
    public static getInstance(): AuthManagementController
    {
        if (!AuthManagementController.instance)
        {
            AuthManagementController.instance = new AuthManagementController(UserManagementService.getInstance(), CustomerManagementService.getInstance(), Enforce);
        }

        return AuthManagementController.instance;
    }

    /**
     * Handles the login request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public loginHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        const customer = req.user as ICustomer;

        const token: string = "Bearer " + JWT.generateJWT({
            id: customer.customer_id,
            email: customer.email
        });

        res.cookie("access_token", token);
        res.redirect("/api/v1/auth/customer/profile");
    };

    public logoutHandler = async (req: Request, res: Response): Promise<void> =>
    {
        res.clearCookie("access_token");
        res.redirect("/api/v1/auth/login");
    };

    /**
     * Handles Google SSO callback and generates a JWT on success
     */
    public googleSSOCallback = async (req: Request, res: Response): Promise<void> =>
    {
        const user = req.user as IUser;

        const token: string = "Bearer " + JWT.generateJWT({
            id: user.user_id,
            email: user.email
        });

        res.cookie("access_token", token);
        res.redirect("/api/v1/auth/user/profile");
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     */
    public getUserProfile = async (req: Request, res: Response) =>
    {
        try
        {
            const userId: string = (<JwtPayload>req.user).id;

            const user: IUser = await this.userService.getUserById({ id: userId });

            if (!user)
            {
                this.handleFailResponse(res, new HttpError(HttpError.NOT_FOUND, "User not found"), HttpStatuses.HTTP_STATUS_NOT_FOUND);

                return;
            }

            res.redirect(process.env.GOOGLE_FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
        }
        catch (error)
        {
            logger.error("Error fetching user profile:", error.message);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     */
    public getCustomerProfile = async (req: Request, res: Response) =>
    {
        try
        {
            const customerId: string = (<JwtPayload>req.user).id;

            const customer: ICustomer = await this.customerService.getCustomerById({ id: customerId });

            if (!customer)
            {
                this.handleFailResponse(res, new HttpError(HttpError.NOT_FOUND, "Customer not found"), HttpStatuses.HTTP_STATUS_NOT_FOUND);

                return;
            }

            res.redirect(process.env.GOOGLE_FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
        }
        catch (error)
        {
            logger.error("Error fetching customer profile:", error.message);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    /**
     * Handles the success service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    // @ts-ignore
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the failure service response.
     *
     * @param res - The response object.
     * @param error - The error message to send.
     * @param status - The HTTP status code to set.
     */
    private handleFailResponse(res: Response, error: CustomError, status: number = HttpStatuses.HTTP_STATUS_UNAUTHORIZED): void
    {
        new ServiceResponse(res, false)
            .setStatus(status)
            .setOutcome(error)
            .send();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
