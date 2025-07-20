import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import Config from "@config/system-config/Config";
import { CustomError } from "@errors/CustomError";
import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    IServiceData,
    IUserProfile,
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { IAuthJwtData } from "@modules/auth-service/authorization/verify/jwt/io/IJwt";
import { AuthController } from "@modules/auth-service/controllers/auth/AuthController";
import { AuthConstants } from "@modules/auth-service/controllers/io/AuthConstants";
import { LoginDataValidator } from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { PasswordValidator } from "@modules/auth-service/controllers/validator/PasswordValidator";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer, OnboardingStatuses } from "@modules/user-service/services/io/ICustomer";
import { IUser } from "@modules/user-service/services/io/IUser";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { CustomRequest } from "@utils/http/CustomRequest";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import dotenv from "dotenv";
import { NextFunction, Response } from "express";
import { ValidationResult } from "joi";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";
import {CacheKeys} from "@common/io/enum/CacheKeys";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * Controller class for handling authentication-related operations.
 * This class provides methods to create, delete, retrieve, and assign authentication.
 */
export class AuthControllerImpl implements AuthController
{
    /**
     * The singleton instance of `AuthController`.
     * @private
     */
    private static instance: AuthController;

    /**
     * Constructs a new AuthController instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthControllerImpl.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of AuthController.
     *
     * @returns The singleton instance of AuthController.
     */
    public static getInstance(): AuthController
    {
        if (!AuthControllerImpl.instance)
        {
            AuthControllerImpl.instance = new AuthControllerImpl(Enforce);
        }

        return AuthControllerImpl.instance;
    }

    /**
     * Handles retrieving the profile of the currently authenticated user.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchProfileHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        if (!req.service_data?.verified_user)
        {
            const errMessage: string = "User not found in request object";
            logger.error(errMessage);

            next(new HttpError(HttpError.NOT_FOUND, errMessage));

            return;
        }

        this.handleSuccessResponse(res, req.service_data.verified_user);
    };

    /**
     * Handle fetching of the user's profile based on JWT authentication
     * @param req - The request object.
     * @param res - The response object.
     */
    public afterLoginHandler: (req: IVerifiedRequest, res: Response) => Promise<void> = async (req: IVerifiedRequest, res: Response) =>
    {
        const validation: ValidationResult = LoginDataValidator.validateAfterLoginRequestBody(req.query);

        if (validation.error)
        {
            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, validation.error.message), HttpStatuses.HTTP_STATUS_BAD_REQUEST);

            return;
        }

        try
        {
            const { login_type, access_token, heroboard_id } = validation.value;

            let redirectTo: string = `${process.env.FRONTEND_HOST}/auth-google?access_token=${access_token}`;

            if (login_type === LoginTypes.REVIEWER_LOGIN)
            {
                const location: ILocation = await LocationServiceImpl.getInstance().fetchById({ id: heroboard_id }, {}, false);

                if (!location)
                {
                    this.handleFailResponse(res, new HttpError(HttpError.NOT_FOUND, "Location not found"), HttpStatuses.HTTP_STATUS_NOT_FOUND);

                    return;
                }

                const baseUrl: string = process.env.GOOGLE_REVIEWS_URL || Config.getInstance().reviewsConfig.review_page_url;

                redirectTo = `${baseUrl}?placeid=${location.place_id}`;
            }

            res.redirect(redirectTo);
        }
        catch (error)
        {
            logger.error(`Error redirecting to user profile: ${error.message}`);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    /**
     * Handles the refresh of the JWT token.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public refreshJwtTokenHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const user: IUserProfile = req.service_data.verified_user;

            const jwt: string = AuthenticationService.generateJWT({ login_type: user.login_type }, {
                subject: user.id,
                expiresIn: "7d"
            });

            this.handleSuccessResponse(res, { access_token: `Bearer ${jwt}` });
        }
        catch (error)
        {
            logger.error(`Error refreshing JWT token: ${error.message}`);

            this.handleFailResponse(res, new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"), HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        }
    };

    /**
     * Handles the create password request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        const validation: ValidationResult = PasswordValidator.validateCreatePasswordRequestBody(req.body);

        if (validation.error)
        {
            next(new ValidationError(ValidationError.INPUT, validation.error.message));

            return;
        }

        try
        {
            const serviceData: IServiceData = req.service_data;
            const { id, login_type, is_self_onboarded } = serviceData.verified_user;

            switch (login_type)
            {
                case LoginTypes.CUSTOMER_LOGIN:
                    await CustomerServiceImpl.getInstance().update({
                        id,
                        onboarding_status: OnboardingStatuses.PASSWORD_CREATED,
                        password: validation.value.password,
                        is_role_needed: is_self_onboarded
                    });
                    break;

                case LoginTypes.USER_LOGIN:
                    await UserServiceImpl.getInstance().update({
                        id,
                        password: validation.value.password
                    }, {}, serviceData);
                    break;
                default:
                    next(new ValidationError(ValidationError.INPUT, `Unsupported login type: ${login_type}`));

                    return;
            }

            const jwt: string = AuthenticationService.generateJWT({ login_type }, {
                subject: id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            });

            await RedisCacheUtils.getInstance().invalidateCacheByPrefixes(CacheKeys.ACTOR, CacheKeys.CUSTOMER, CacheKeys.PERMISSION, CacheKeys.ROLE, CacheKeys.GROUP);

            req.headers.authorization = `${AuthConstants.BEARER_PREFIX}${jwt}`;
            const authJwtData: IAuthJwtData = await AuthenticationService.verifyJwt(jwt, false);

            if(login_type === LoginTypes.CUSTOMER_LOGIN && is_self_onboarded === true)
            {
                await CustomerServiceImpl.getInstance().update({
                    id,
                    onboarding_status: OnboardingStatuses.PAYMENT_METHOD_ATTACHED
                })
            }

            this.handleSuccessResponse(res, authJwtData.user, false, HttpStatuses.HTTP_STATUS_CREATED);
        }
        catch (error)
        {
            logger.error(`Failed to create password with error: ${error.message}`);
            next(error);

            return;
        }
    };

    /**
     * Handles the forgot password request.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public forgotHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        const validation: ValidationResult = PasswordValidator.validateForgotPasswordRequestBody(req.body);

        if (validation.error)
        {
            next(new ValidationError(ValidationError.INPUT, validation.error.message));

            return;
        }

        // TODO: Optimize and clean up this code
        let login_type: string = LoginTypes.CUSTOMER_LOGIN;
        const customer: Partial<ICustomer> = await CustomerServiceImpl.getInstance().fetchByEmail({ email: validation.value.email }, false, {});
        let id: string = customer?.customer_id;
        let password: string = customer?.password;
        let first_name: string = customer?.first_name;
        let last_name: string = customer?.last_name;

        if (!customer)
        {
            const user: Partial<IUser> = await UserServiceImpl.getInstance().fetchByEmail({ email: validation.value.email }, false);

            if (!user)
            {
                this.handleSuccessResponse(
                    res,
                    { message: "If an account with this email exists, we have sent a reset link." },
                    false,
                    HttpStatuses.HTTP_STATUS_CREATED
                );

                return;
            }

            login_type = LoginTypes.USER_LOGIN;
            id = user.user_id;
            password = user.password;
            first_name = user.first_name;
            last_name = user.last_name;
        }

        const access_token: string = AuthenticationService.generateJWT({ login_type }, {
            subject: id,
            expiresIn: Constants.DEFAULT_JWT_EXPIRATION
        }, password);

        const { queues } = RabbitConfig;

        await RabbitManager.getInstance().publish({
                from: process.env.FROM_MAIL,
                to: validation.value.email,
                subject: SendGridTemplates[Actions.FORGOT_PASSWORD].subject,
                data: {
                    first_name: first_name,
                    last_name: last_name,
                    action: Actions.FORGOT_PASSWORD,
                    customer_id: id,
                    access_token: `${AuthConstants.BEARER_PREFIX}${access_token}`
                }
            },
            queues.notificationCommand.exchange,
            queues.notificationCommand.bindingKey
        );

        this.handleSuccessResponse(res, {}, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination -Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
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
