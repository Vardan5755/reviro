import { Constants } from "@common/io/Constants";
import { IAuthUserPayload } from "@config/auth/io/IAuth";
import { CustomError } from "@errors/CustomError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    AuthScopes
} from "@modules/authentication-management-service/authorization/authorize/io/AuthenticationOptions";
import {
    JWT
} from "@modules/authentication-management-service/authorization/verify/jwt/JWT";
import {
    AuthConfig
} from "@modules/authentication-management-service/controllers/io/AuthConfig";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import {
    OAuthLoginController
} from "@modules/authentication-management-service/controllers/oauth/OAuthLoginController";
import {
    LoginDataValidator
} from "@modules/authentication-management-service/controllers/validator/LoginDataValidator";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";
import { constants as HttpStatuses } from "node:http2";
import passport from "passport";

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class OAuthLoginControllerImpl implements OAuthLoginController
{
    /**
     * The singleton instance of `OAuthController`.
     * @private
     */
    private static instance: OAuthLoginController;

    /**
     * Constructs a new OAuthController instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OAuthController.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of OAuthController.
     *
     * @returns The singleton instance of OAuthController.
     */
    public static getInstance(): OAuthLoginController
    {
        if (!OAuthLoginControllerImpl.instance)
        {
            OAuthLoginControllerImpl.instance = new OAuthLoginControllerImpl(Enforce);
        }

        return OAuthLoginControllerImpl.instance;
    }

    /**
     * Handles the login authentication request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public oauthLoginHandler: (req: Request, res: Response, next: NextFunction) => void = (req: Request, res: Response, next: NextFunction): void =>
    {
        const validation: ValidationResult = LoginDataValidator.validateLoginRequestBody(req.query);

        if (validation.error)
        {
            return this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        }

        const strategyName: string = AuthConfig.getInstance().authConfig().get(AuthConstants.OAUTH).get(validation.value.login_type).getStrategyName();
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
     * Handles Google SSO callback and generates a JWT on successful authentication.
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public oauthCallbackHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const user = req.user as IAuthUserPayload;

            const jwt: string = JWT.generateJWT({ login_type: user.login_type }, {
                subject: user.id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            });

            res.cookie(AuthConstants.ACCESS_TOKEN, `${AuthConstants.BEARER_PREFIX}${jwt}`, { maxAge: 3600000 });

            res.redirect(AuthConstants.USER_PROTECTED_ROUTE);
        }
        catch (error)
        {
            next(error);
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
