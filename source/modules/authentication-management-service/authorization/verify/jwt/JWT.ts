import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload, SignOptions, VerifyErrors } from "jsonwebtoken";
import { HttpError } from "../../../../../errors/HttpError";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";
import { JWT_ERRORS, JWTError } from "./io/JwtPayload";
import { TokenError } from "../../../../../errors/TokenError";
import { ValidationResult } from "joi";
import { JwtValidator } from "./validator/JwtValidator";
import { ValidationError } from "../../../../../errors/ValidationError";
import {
    UserDataValidator
} from "../../../../user-management-service/services/validator/UserDataValidator";
import {
    IVerifiedRequest,
    LoggedInUser
} from "../../authorize/io/IVerifiedRequest";
import { AuthProperties } from "../../../controllers/io/AuthProperties";
import {
    UserManagementServiceImpl
} from "../../../../user-management-service/services/impl/UserManagementServiceImpl";
import {
    CustomerManagementServiceImpl
} from "../../../../customer-management-service/services/impl/CustomerManagementServiceImpl";
import { LoginTypes } from "../../../../../common/io/LoginTypes";
import Role from "../../../../../config/db/models/Role";
import Permission from "../../../../../config/db/models/Permission";
import Group from "../../../../../config/db/models/Group";
import {
    CustomerDataValidator
} from "../../../../customer-management-service/services/validator/CustomerDataValidator";
import { IServiceConfig } from "./io/IConfig";

const logger: pino.Logger = createLogger(module);

export class JWT
{
    /**
     * Services for different login types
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
        }
    };

    /**
     * Middleware to authenticate JWT token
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
            validRequest.service_data.user = validation.value;

            next();
        }
        catch (error)
        {
            next(error);
        }
    };

    /**
     * Verify JWT token
     * @param req - Request
     */
    private static verify: (req: Request) => JwtPayload = (req: Request): JwtPayload =>
    {
        const authHeader: string = req.cookies?.access_token;

        if (!authHeader || !authHeader.startsWith(AuthProperties.BEARER_PREFIX))
        {
            throw new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed");
        }

        const token: string = authHeader.split(AuthProperties.EMPTY_SPACE)[1];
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
