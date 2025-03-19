import { Constants } from "@common/io/Constants";
import { IAuthUserPayload } from "@config/auth/io/IAuth";
import { CustomError } from "@errors/CustomError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    AuthenticationService
} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import {
    IAuthJwtData
} from "@modules/auth-service/authorization/verify/jwt/io/IJwt";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import {
    AuthConstants
} from "@modules/auth-service/controllers/io/AuthConstants";
import {
    LocalLoginController
} from "@modules/auth-service/controllers/local/LocalLoginController";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";
import { constants as HttpStatuses } from "node:http2";
import passport from "passport";

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class LocalLoginControllerImpl implements LocalLoginController
{
    /**
     * The singleton instance of `LocalController`.
     * @private
     */
    private static instance: LocalLoginController;

    /**
     * Constructs a new LocalController instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocalController.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of LocalController.
     *
     * @returns The singleton instance of LocalController.
     */
    public static getInstance(): LocalLoginController
    {
        if (!LocalLoginControllerImpl.instance)
        {
            LocalLoginControllerImpl.instance = new LocalLoginControllerImpl(Enforce);
        }

        return LocalLoginControllerImpl.instance;
    }

    /**
     * Handles the login authentication request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public loginAuthHandler: (req: Request, res: Response, next: NextFunction) => void = (req: Request, res: Response, next: NextFunction): void =>
    {
        const validation: ValidationResult = LoginDataValidator.validateLocalLoginRequestBody(req.body);

        if (validation.error)
        {
            return this.handleFailResponse(res, new ValidationError(ValidationError.INPUT, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        }

        const strategyName: string = AuthConfig.getInstance().authConfig().get(AuthConstants.LOCAL).get(validation.value.login_type).getStrategyName();

        passport.authenticate(strategyName, { session: false, failWithError: true })(req, res, next);
    };

    /**
     * Handles the login request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public loginHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const user = req.user as IAuthUserPayload;

            const jwt: string = AuthenticationService.generateJWT({ login_type: user.login_type }, {
                subject: user.id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            });

            const authJwtData: IAuthJwtData = await AuthenticationService.verifyJwt(jwt, false);

            res.cookie(AuthConstants.ACCESS_TOKEN, `${AuthConstants.BEARER_PREFIX}${jwt}`, { maxAge: 60 * 60 * 1000 });

            new ServiceResponse(res)
                .setStatus(HttpStatuses.HTTP_STATUS_OK)
                .setOutcome(authJwtData.user)
                .send();
        }
        catch (error)
        {
            next(error);
        }
    };

    /**
     * Handles the logout request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public logoutHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void> = async (req: IVerifiedRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        res.clearCookie(AuthConstants.ACCESS_TOKEN);
        res.redirect(AuthConstants.LOGIN_ROUTE);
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
            .setOutcome(null, null, [error])
            .send();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
