import { LoginTypes } from "@common/io/LoginTypes";
import { HttpError } from "@errors/HttpError";
import { TokenError } from "@errors/TokenError";
import { ValidationError } from "@errors/ValidationError";
import {
    CustomerManagementServiceImpl
} from "@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl";
import {
    CustomerDataValidator
} from "@modules/user-management-service/services/customer/validator/CustomerDataValidator";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import {
    ReviewerDataValidator
} from "@modules/user-management-service/services/reviewer/validator/ReviewerDataValidator";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import {
    UserDataValidator
} from "@modules/user-management-service/services/user/validator/UserDataValidator";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";
import jwt, { JwtPayload, SignOptions, VerifyErrors } from "jsonwebtoken";
import pino from "pino";
import {
    AuthConstants
} from "source/modules/authentication-management-service/controllers/io/AuthConstants";
import Group from "../../../../../config/db/models/Group";
import Permission from "../../../../../config/db/models/Permission";
import Role from "../../../../../config/db/models/Role";
import {
    IVerifiedRequest,
    LoggedInUser
} from "../../authorize/io/IVerifiedRequest";
import { IServiceConfig } from "./io/IConfig";
import { JWT_ERRORS, JWTError } from "./io/JwtPayload";
import { JwtValidator } from "./validator/JwtValidator";

const logger: pino.Logger = createLogger(module);

/**
 * Class to handle JWT token verification and authentication
 */
export class JWT
{
    /**
     * Services for different login types
     *
     * @private
     */
    private static readonly services: Record<LoginTypes, IServiceConfig> = {
        [LoginTypes.USER_LOGIN]: {
            instance: UserManagementServiceImpl.getInstance(),
            validator: UserDataValidator
        },
        [LoginTypes.CUSTOMER_LOGIN]: {
            instance: CustomerManagementServiceImpl.getInstance(),
            validator: CustomerDataValidator
        },
        [LoginTypes.REVIEWER_LOGIN]: {
            instance: ReviewerManagementServiceImpl.getInstance(),
            validator: ReviewerDataValidator
        }
    };

    /**
     * Middleware to authenticate JWT token
     *
     * @param req - Request
     * @param res - Response
     * @param next - Next function
     */
    public static authenticateJWT: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction) =>
    {
        try
        {
            const { sub, payload }: JwtPayload = this.verify(req);

            const user: LoggedInUser = await this.services[payload.login_type].instance.fetchById({ id: sub }, {
                include: [
                    {
                        model: Role,
                        include: [Permission]
                    },
                    {
                        model: Group,
                        include: [{ model: Role, include: [Permission] }]
                    }
                ]
            });

            const validation: ValidationResult = this.services[payload.login_type].validator.outputValidate(user);

            if (validation.error)
            {
                next(new ValidationError(ValidationError.OUTPUT, validation.error.message));
            }

            const validRequest: IVerifiedRequest = <IVerifiedRequest>req;
            validRequest.service_data = validRequest.service_data || {};
            validRequest.service_data.verified_user = validation.value;

            next();
        }
        catch (error)
        {
            next(error);
        }
    };

    /**
     * Verify JWT token
     *
     * @param req - Request
     */
    private static verify: (req: Request) => JwtPayload = (req: Request): JwtPayload =>
    {
        const authHeader: string = req.cookies?.access_token;

        if (!authHeader || !authHeader.startsWith(AuthConstants.BEARER_PREFIX))
        {
            throw new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed");
        }

        const token: string = authHeader.split(AuthConstants.EMPTY_SPACE)[1];

        let validation: ValidationResult;

        jwt.verify(token, process.env.JWT_SECRET!, (error: VerifyErrors, decoded: JwtPayload) =>
        {
            if (error)
            {
                this.handleJWTError(error);
            }

            validation = JwtValidator.payloadValidate(decoded);

            if (validation.error)
            {
                throw new ValidationError(ValidationError.INPUT, validation.error.message);
            }
        });

        return validation.value;
    };

    /**
     * Middleware to verify JWT token and protect routes
     *
     * @param req - Request
     * @param res - Response
     * @param next - Next function
     */
    public static verifyJwtToken: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            this.verify(req);
            next();
        }
        catch (error)
        {
            logger.error("Error verifying JWT token:", error.message);
            next(error);
        }
    };

    /**
     * Generate a JWT token for the authentication
     *
     * @returns A signed JWT token
     * @param payload
     * @param signOptions
     */
    public static generateJWT: (payload: JwtPayload, signOptions: SignOptions) => string = (payload: JwtPayload, signOptions: SignOptions): string =>
    {
        try
        {
            return jwt.sign({ payload }, process.env.JWT_SECRET!, {
                ...signOptions,
                expiresIn: payload.expiresIn || "1h"
            });
        }
        catch (error)
        {
            const errMessage: string = `Error generating JWT token: ${error.message}`;

            logger.error(errMessage);
            throw new TokenError(TokenError.TOKEN_GENERATION_FAILED, errMessage);
        }
    };

    /**
     * Handle JWT verification errors
     *
     * @param error - Error
     */
    private static handleJWTError: (error: Error) => never = (error: Error) =>
    {
        const jwtError: JWTError = JWT_ERRORS[error.name];
        const errMessage: string = `JWT verification error:  ${error.name}: ${jwtError.message}`;

        logger.error(errMessage, error);

        throw new TokenError(jwtError.code, errMessage);
    };
}
