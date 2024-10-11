import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { CustomerManagementService } from "../../customer-management-service/services/CustomerManagementService";
import { ICustomer } from "../../customer-management-service/services/io/ICustomer";
import bcrypt from "bcrypt";
import { CustomError } from "../../../errors/CustomError";
import { HttpError } from "../../../errors/HttpError";
import { Jwt } from "../../../utils/jwt/Jwt";
import { LoginDataValidator } from "./validator/LoginDataValidator";
import { ValidationResult } from "joi";
import { ValidationError } from "../../../errors/ValidationError";
import { JwtPayload } from "../../../utils/jwt/io/JwtPayload";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class AuthManagementController
{
    private static instance: AuthManagementController;
    private service: CustomerManagementService;

    /**
     * Constructs a new AuthManagementController instance.
     *
     * @param service - The AuthManagementService instance to use for authentication operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CustomerManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use AuthManagementController.getInstance() instead of new.");
        }

        this.service = service;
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
            AuthManagementController.instance = new AuthManagementController(CustomerManagementService.getInstance(), Enforce);
        }

        return AuthManagementController.instance;
    }

    /**
     * Handles login requests with email and password.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public loginHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        const validation: ValidationResult = LoginDataValidator.validateCustomerLoginRequestBody(req.body);

        if (validation.error)
        {
            this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message));

            return;
        }

        const { email, password } = validation.value;

        try
        {
            const customer: ICustomer = await this.service.getCustomerByEmail({ email });

            if (!customer)
            {
                this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Invalid email or password"));

                return;
            }

            const isPasswordValid: boolean = await bcrypt.compare(password, customer.password || "");

            if (!isPasswordValid)
            {
                this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Invalid email or password"));

                return;
            }

            return this.handleSuccessResponse(res, { token: Jwt.generateToken(customer) });
        }
        catch (error)
        {
            logger.error("Error during login:", error.message);
            next(error);
        }
    };

    /**
     * Handles Google SSO callback and generates a JWT on success
     */
    public googleSSOCallback = async (req: Request, res: Response): Promise<void> =>
    {
        const customer = req.user as ICustomer;

        const token: string = "Bearer " + Jwt.generateToken(customer);

        res.cookie("access_token", token);
        res.redirect(`/api/v1/auth/profile?token=${token}`);
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     */
    public getProfile = async (req: Request, res: Response) =>
    {
        try
        {
            const userId: string = (<JwtPayload>req.user).id;

            const customer: ICustomer = await this.service.getCustomerById({ id: userId });

            if (!customer)
            {
                this.handleFailResponse(res, new HttpError(HttpError.NOT_FOUND, "User not found"), HttpStatuses.HTTP_STATUS_NOT_FOUND);

                return;
            }

            this.handleSuccessResponse(res, customer);
        }
        catch (error)
        {
            logger.error("Error fetching profile:", error.message);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    public failureHandler = async (req: Request, res: Response) =>
    {
        res.redirect("/");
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
     * Handles the case when a customer is not found during login.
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
