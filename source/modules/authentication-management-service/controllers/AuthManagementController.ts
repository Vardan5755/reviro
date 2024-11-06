import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { CustomError } from "../../../errors/CustomError";
import { JWT } from "../authorization/verify/jwt/JWT";
import {
    ICustomer
} from "../../customer-management-service/services/io/ICustomer";
import { HttpError } from "../../../errors/HttpError";
import Config from "../../../config/system-config/Config";
import {
    IVerifiedRequest
} from "../authorization/authorize/io/IVerifiedRequest";
import { AuthProperties } from "./io/AuthProperties";
import passport from "passport";
import { ValidationResult } from "joi";
import { LoginDataValidator } from "./validator/LoginDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import {
    UserAuthStrategy
} from "../../../config/auth/sso/strategies/UserAuthStrategy";
import { LoginTypes } from "../../../common/io/LoginTypes";
import {
    CustomerAuthStrategy
} from "../../../config/auth/sso/strategies/CustomerAuthStrategy";
import { IAuthUserPayload } from "../../../config/auth/io/IAuth";
import { InstantiationError } from "../../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class AuthManagementController
{
    private static instance: AuthManagementController;

    /**
     * Constructs a new AuthManagementController instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthManagementController.getInstance() instead of new.");
        }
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
            AuthManagementController.instance = new AuthManagementController(Enforce);
        }

        return AuthManagementController.instance;
    }

    /**
     * Handles the login authentication request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public localLoginAuthenticationHandler: (req: Request, res: Response, next: NextFunction) => void = (req: Request, res: Response, next: NextFunction): void =>
    {
        passport.authenticate("local", { session: false })(req, res, next);
    };

    /**
     * Handles the login authentication request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public ssoLoginAuthenticationHandler: (req: Request, res: Response, next: NextFunction) => void = (req: Request, res: Response, next: NextFunction): void =>
    {
        const validation: ValidationResult = LoginDataValidator.validateSSOLoginRequestBody(req.body);

        if (validation.error)
        {
            return this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        }

        const strategyName: string =
            validation.value.login_type === LoginTypes.USER_LOGIN
                ? UserAuthStrategy.getInstance().getStrategyName()
                : CustomerAuthStrategy.getInstance().getStrategyName();

        passport.authenticate(strategyName, {
            session: false,
            scope: [
                "profile",
                "email"
            ]
        })(req, res, next);
    };

    /**
     * Handles the login request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public localLoginHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const customer = req.user as ICustomer;

            const jwt: string = JWT.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, { subject: customer.customer_id });

            res.cookie(AuthProperties.ACCESS_TOKEN, `${AuthProperties.BEARER_PREFIX}${jwt}`, {
                httpOnly: true,
                maxAge: 60 * 60 * 1000
            });
            res.redirect(AuthProperties.CUSTOMER_PROTECTED_ROUTE);
        }
        catch (error)
        {
            next(error);
        }
    };

    public logoutHandler = async (req: IVerifiedRequest, res: Response): Promise<void> =>
    {
        res.clearCookie(AuthProperties.ACCESS_TOKEN);
        res.redirect(AuthProperties.LOGIN_ROUTE);
    };

    /**
     * Handles Google SSO callback and generates a JWT on successful authentication.
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public googleSSOCallbackHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const user = req.user as IAuthUserPayload;

            const jwt: string = JWT.generateJWT({ login_type: user.login_type }, { subject: user.id });

            res.cookie(AuthProperties.ACCESS_TOKEN, `${AuthProperties.BEARER_PREFIX}${jwt}`, {
                httpOnly: true,
                maxAge: 60 * 60 * 1000
            });

            res.redirect(user.login_type === LoginTypes.USER_LOGIN ? AuthProperties.USER_PROTECTED_ROUTE : AuthProperties.CUSTOMER_PROTECTED_ROUTE);
        }
        catch (error)
        {
            next(error);
        }
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     * @param req - The request object.
     * @param res - The response object.
     */
    public userProfileHandler: (req: IVerifiedRequest, res: Response) => Promise<void> = async (req: IVerifiedRequest, res: Response) =>
    {
        try
        {
            res.redirect(process.env.GOOGLE_FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
        }
        catch (error)
        {
            logger.error("Error redirecting to user profile:", error.message);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     * @param req - The request object.
     * @param res - The response object.
     */
    public customerProfileHandler: (req: Request, res: Response) => Promise<void> = async (req: Request, res: Response) =>
    {
        try
        {
            res.redirect(process.env.GOOGLE_FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
        }
        catch (error)
        {
            logger.error("Error redirecting to customer profile:", error.message);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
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
