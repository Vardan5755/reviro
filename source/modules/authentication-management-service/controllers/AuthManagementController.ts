import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { IAuthUserPayload } from "@config/auth/io/IAuth";
import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import {
    UserLocalStrategy
} from "@config/auth/local/strategies/UserLocalStrategy";
import {
    CustomerGoogleAuthStrategy
} from "@config/auth/sso/strategies/CustomerGoogleAuthStrategy";
import {
    ReviewerGoogleAuthStrategy
} from "@config/auth/sso/strategies/ReviewerGoogleAuthStrategy";
import {
    UserGoogleAuthStrategy
} from "@config/auth/sso/strategies/UserGoogleAuthStrategy";
import { CustomError } from "@errors/CustomError";
import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    AuthScopes
} from "@modules/authentication-management-service/authorization/authorize/io/AuthenticationOptions";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";
import { constants as HttpStatuses } from "node:http2";
import passport from "passport";
import pino from "pino";
import Config from "../../../config/system-config/Config";
import {
    IVerifiedRequest
} from "../authorization/authorize/io/IVerifiedRequest";
import { JWT } from "../authorization/verify/jwt/JWT";
import { LoginDataValidator } from "./validator/LoginDataValidator";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class AuthManagementController
{
    /**
     * The singleton instance of `AuthManagementController`.
     * @private
     */
    private static instance: AuthManagementController;

    /**
     * All strategies.
     * @private
     */
    private readonly authStrategies: Map<AuthConstants, Map<string, AuthStrategy>>;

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

        this.authStrategies = new Map<AuthConstants, Map<string, AuthStrategy>>([
            [
                AuthConstants.SSO,
                new Map<string, AuthStrategy>([
                    [
                        LoginTypes.USER_LOGIN,
                        UserGoogleAuthStrategy.getInstance()
                    ],
                    [

                        LoginTypes.CUSTOMER_LOGIN,
                        CustomerGoogleAuthStrategy.getInstance()
                    ],
                    [
                        LoginTypes.REVIEWER_LOGIN,
                        ReviewerGoogleAuthStrategy.getInstance()
                    ]
                ])
            ],
            [
                AuthConstants.LOCAL,
                new Map<string, AuthStrategy>([
                    [
                        LoginTypes.USER_LOGIN,
                        UserLocalStrategy.getInstance()
                    ],
                    [
                        LoginTypes.CUSTOMER_LOGIN,
                        CustomerLocalStrategy.getInstance()
                    ]
                ])
            ]
        ]);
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
        const validation: ValidationResult = LoginDataValidator.validateLoginRequestBody(req.body);

        if (validation.error)
        {
            return this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        }

        const strategyName: string = this.authStrategies.get(AuthConstants.LOCAL).get(validation.value.login_type).getStrategyName();

        passport.authenticate(strategyName, { session: false })(req, res, next);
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
        const validation: ValidationResult = LoginDataValidator.validateLoginRequestBody(req.query);

        if (validation.error)
        {
            return this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        }

        const strategyName: string = this.authStrategies.get(AuthConstants.SSO).get(validation.value.login_type).getStrategyName();
        let scope: string[] = [
            AuthScopes.PROFILE,
            AuthScopes.EMAIL
        ];

        if (req.originalUrl.includes(AuthConstants.CALLBACK_ROUTE))
        {
            scope = [AuthScopes.GOOGLE];
        }

        passport.authenticate(strategyName, {
            session: false,
            scope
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
            const user = req.user as IAuthUserPayload;

            const jwt: string = JWT.generateJWT({ login_type: user.login_type }, { subject: user.id });

            res.cookie(AuthConstants.ACCESS_TOKEN, `${AuthConstants.BEARER_PREFIX}${jwt}`, { maxAge: 60 * 60 * 1000 });
            res.redirect(AuthConstants.USER_PROTECTED_ROUTE);
        }
        catch (error)
        {
            next(error);
        }
    };

    public logoutHandler = async (req: IVerifiedRequest, res: Response): Promise<void> =>
    {
        res.clearCookie(AuthConstants.ACCESS_TOKEN);
        res.redirect(AuthConstants.LOGIN_ROUTE);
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

            res.cookie(AuthConstants.ACCESS_TOKEN, `${AuthConstants.BEARER_PREFIX}${jwt}`, { maxAge: 60 * 60 * 1000 });

            res.redirect(AuthConstants.USER_PROTECTED_ROUTE);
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
            res.redirect(process.env.FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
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
            res.redirect(process.env.FRONTEND_HOST || Config.getInstance().authConfig.frontend_url);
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
