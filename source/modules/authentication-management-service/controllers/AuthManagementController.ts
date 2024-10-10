import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { HttpError } from "../../../errors/HttpError";
import { CustomerManagementService } from "../../customer-management-service/services/CustomerManagementService";
import { ICustomer } from "../../customer-management-service/services/io/ICustomer";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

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
        const { email, password } = req.body;

        try
        {
            const customer: ICustomer = await this.service.getCustomerByEmail({ email });

            if (!customer)
            {
                this.handleNotAuthorized(res, "Invalid email or password");

                return;
            }

            const isPasswordValid: boolean = await bcrypt.compare(password, customer.password || "");

            if (!isPasswordValid)
            {
                this.handleNotAuthorized(res, "Invalid email or password");

                return;
            }

            return this.handleSuccessResponse(res, { token: generateToken(customer) });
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
        const customer: ICustomer = req.user as ICustomer;
        const token: string = generateToken(customer);

        return this.handleSuccessResponse(res, { token });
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
     * @param message
     */
    private handleNotAuthorized(res: Response, message: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_AUTHORIZED, message);
        new ServiceResponse(res, false)
            .setStatus(HttpStatuses.HTTP_STATUS_UNAUTHORIZED)
            .setOutcome(httpError)
            .send();
    }
}

/**
 * Generate a JWT token for the authenticated customer
 * @param customer The authenticated customer object
 * @returns A signed JWT token
 */
const generateToken = (customer: ICustomer): string =>
{
    return jwt.sign({ id: customer.customer_id, email: customer.email }, process.env.JWT_SECRET!, { expiresIn: "1h" });
};

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
