import { LoginTypes } from "@common/io/LoginTypes";
import Group from "@config/db/models/Group";
import Permission from "@config/db/models/Permission";
import Role from "@config/db/models/Role";
import Config from "@config/system-config/Config";
import { ServerError } from "@errors/ServerError";
import { TokenError } from "@errors/TokenError";
import { ValidationError } from "@errors/ValidationError";
import {
    IAuthJwtData,
    JWT_ERRORS,
    JWTError
} from "@modules/authentication-management-service/authorization/verify/jwt/io/IJwt";
import {
    JwtConstants
} from "@modules/authentication-management-service/authorization/verify/jwt/io/JwtConstants";
import {
    CustomerManagementServiceImpl
} from "@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import jwt, { JwtPayload, SignOptions, VerifyErrors } from "jsonwebtoken";
import pino from "pino";
import {
    IUserProfile,
    LoggedInUser
} from "../../authorize/io/IVerifiedRequest";
import { IServiceConfig } from "./io/IConfig";
import { JwtValidator } from "./validator/JwtValidator";

dotenv.config();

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
        [LoginTypes.USER_LOGIN]: { instance: UserManagementServiceImpl.getInstance() },
        [LoginTypes.CUSTOMER_LOGIN]: { instance: CustomerManagementServiceImpl.getInstance() },
        [LoginTypes.REVIEWER_LOGIN]: { instance: ReviewerManagementServiceImpl.getInstance() }
    };

    /**
     * Middleware to authenticate JWT token
     *
     * @param token - JWT token to authenticate
     * @param ignoreExpire - Ignore expiration
     */
    public static verifyJwt: (token: string, ignoreExpire: boolean) => Promise<IAuthJwtData> = async (token: string, ignoreExpire: boolean): Promise<IAuthJwtData> =>
    {
        try
        {
            const payload: JwtPayload = this.verify(token, ignoreExpire);

            const user: LoggedInUser = await this.services[payload.login_type].instance.fetchById({ id: payload.sub }, {
                include: [
                    {
                        model: Role,
                        include: [
                            {
                                model: Permission,
                                attributes: [JwtConstants.ATTRIBUTES.NAME],
                                through: { attributes: [] }
                            }
                        ]
                    },
                    {
                        model: Group,
                        include: [
                            {
                                model: Role,
                                include: [
                                    {
                                        model: Permission,
                                        attributes: [JwtConstants.ATTRIBUTES.NAME],
                                        through: { attributes: [] }
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });

            const userProfile: IUserProfile = {
                id: user["user_id"] || user["customer_id"] || user["reviewer_id"],
                login_type: payload.login_type,
                access_token: token,
                google_id: user.google_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                groups: user.groups,
                roles: user.roles,
                created_at: user.created_at,
                updated_at: user.updated_at
            };

            return { user: userProfile, payload };
        }
        catch (error)
        {
            const errMessage: string = `Error authenticating JWT token: ${error.message}`;

            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    };

    /**
     * Verify JWT token
     *
     * @param token - JWT token to verify
     * @param ignoreExpiration - Ignore expiration
     */
    public static verify: (token: string, ignoreExpiration?: boolean) => JwtPayload = (token: string, ignoreExpiration: boolean = false): JwtPayload =>
    {
        let validation: ValidationResult;

        jwt.verify(token, (process.env.JWT_SECRET || Config.getInstance().authConfig.jwt_secret), { ignoreExpiration }, (error: VerifyErrors, decoded: JwtPayload) =>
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
     * Generate a JWT token for the authentication
     *
     * @returns A signed JWT token
     * @param payload - Payload to sign
     * @param signOptions - Sign options
     */
    public static generateJWT: (payload: JwtPayload, signOptions: SignOptions) => string = (payload: JwtPayload, signOptions: SignOptions): string =>
    {
        try
        {
            return jwt.sign({ ...payload }, (process.env.JWT_SECRET || Config.getInstance().authConfig.jwt_secret), {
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
