import { LoginTypes } from "@common/io/enum/LoginTypes";
import Group from "@config/db/models/Group";
import Permission from "@config/db/models/Permission";
import Role from "@config/db/models/Role";
import Config from "@config/system-config/Config";
import { HttpError } from "@errors/HttpError";
import { TokenError } from "@errors/TokenError";
import { ValidationError } from "@errors/ValidationError";
import {
    IAuthJwtData,
    JWT_ERRORS,
    JWTError
} from "@modules/auth-service/authorization/verify/jwt/io/IJwt";
import {
    JwtConstants
} from "@modules/auth-service/authorization/verify/jwt/io/JwtConstants";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {
    ReviewerServiceImpl
} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import {
    UserServiceImpl
} from "@modules/user-service/services/user/impl/UserServiceImpl";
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
export class AuthenticationService
{
    /**
     * Lazy services for different login types
     */
    private static readonly services: Record<LoginTypes, () => IServiceConfig> = {
        [LoginTypes.USER_LOGIN]: (): IServiceConfig => ({ instance: UserServiceImpl.getInstance() }),
        [LoginTypes.CUSTOMER_LOGIN]: (): IServiceConfig => ({ instance: CustomerServiceImpl.getInstance() }),
        [LoginTypes.REVIEWER_LOGIN]: (): IServiceConfig => ({ instance: ReviewerServiceImpl.getInstance() })
    };

    /**
     * Proxy to lazily instantiate and cache the services
     */
    public static readonly lazyServices: Record<LoginTypes, IServiceConfig> = new Proxy<Record<LoginTypes, IServiceConfig>>({} as Record<LoginTypes, IServiceConfig>, {
        get: (target: Record<LoginTypes, IServiceConfig>, prop: LoginTypes): IServiceConfig =>
        {
            if (!(prop in target))
            {
                const serviceFactory: () => IServiceConfig = AuthenticationService.services[prop];

                if (!serviceFactory)
                {
                    throw new Error(`Service not found for login type: ${prop}`);
                }

                target[prop] = serviceFactory();
            }

            return target[prop];
        }
    });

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

            const user: LoggedInUser = await this.lazyServices[payload.login_type].instance.fetchById({ id: payload.sub }, {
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

            return this.constructUserProfile(user, payload, token);
        }
        catch (error)
        {
            logger.error(error.message);
            throw new HttpError(HttpError.NOT_AUTHORIZED, error.message);
        }
    };

    /**
     * Verify JWT token
     *
     * @param token - JWT token to verify
     * @param secret - Secret to verify the token
     * @param ignoreExpiration - Ignore expiration
     */
    public static verify: (token: string, ignoreExpiration?: boolean, secret?: string) => JwtPayload = (token: string, ignoreExpiration: boolean = false, secret: string = process.env.JWT_SECRET): JwtPayload =>
    {
        let validation: ValidationResult;

        jwt.verify(token, (secret || Config.getInstance().authConfig.jwt_secret), { ignoreExpiration }, (error: VerifyErrors, decoded: JwtPayload) =>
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
     * Verify if the token is the first attempt
     *
     * @param token - JWT token to verify
     */
    public static verifyIsFirstAttempt: (token: string) => Promise<Partial<IAuthJwtData>> = async (token: string): Promise<Partial<IAuthJwtData>> =>
    {
        const payload: JwtPayload = this.decode(token);
        const user: LoggedInUser = await this.lazyServices[payload.login_type].instance.fetchById({ id: payload.sub });

        try
        {
            this.verify(token, false, user["password"]);

            return this.constructUserProfile(user, payload, token);
        }
        catch (error)
        {
            return {};
        }
    };

    /**
     * Generate a JWT token for the authentication
     *
     * @returns A signed JWT token
     * @param payload - Payload to sign
     * @param signOptions - Sign options
     * @param secret - Secret to sign the token
     */
    public static generateJWT: (payload: JwtPayload, signOptions: SignOptions, secret?: string) => string = (payload: JwtPayload, signOptions: SignOptions, secret: string = process.env.JWT_SECRET): string =>
    {
        try
        {
            return jwt.sign(payload, (secret || Config.getInstance().authConfig.jwt_secret), { ...signOptions });
        }
        catch (error)
        {
            const errMessage: string = `Error generating JWT token: ${error.message}`;

            logger.error(errMessage);
            throw new TokenError(TokenError.TOKEN_GENERATION_FAILED, errMessage);
        }
    };

    /**
     * Decode a JWT token
     *
     * @param token - JWT token to decode
     */
    private static decode: (token: string) => JwtPayload = (token: string): JwtPayload =>
    {
        try
        {
            return jwt.decode(token) as JwtPayload;
        }
        catch (error)
        {
            const errMessage: string = `Error decoding JWT token: ${error.message}`;

            logger.error(errMessage);
            throw new TokenError(TokenError.TOKEN_DECODE_FAILED, errMessage);
        }
    };

    /**
     * Construct the user profile
     *
     * @param user - The user
     * @param payload - The JWT payload
     * @param token - The JWT token
     */
    private static constructUserProfile(user: LoggedInUser, payload: JwtPayload, token: string): IAuthJwtData
    {
        const userProfile: IUserProfile = {
            id: user["user_id"] || user["customer_id"] || user["reviewer_id"],
            login_type: payload.login_type,
            image: user["image"],
            access_token: `Bearer ${token}`,
            password: user["password"] || "",
            google_id: user.google_id,
            partner_id: user["partner_id"],
            first_name: user.first_name,
            last_name: user.last_name,
            gender: user["gender"] || "",
            is_self_onboarded: user["is_self_onboarded"] || false,
            is_external: user["is_external"] || false,
            title: user["title"] || "",
            phone_number: user["phone_number"] || "",
            landline_number: user["landline_number"] || "",
            email: user.email,
            groups: user.groups,
            roles: user.roles,
            created_at: user.created_at,
            updated_at: user.updated_at
        };

        return { user: userProfile, payload };
    }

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
