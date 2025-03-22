import { LoginTypes } from "@common/io/enum/LoginTypes";
import { Service } from "@common/service/Service";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { IAuthUserPayload } from "@config/auth/io/IAuth";
import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import {
    UserLocalStrategy
} from "@config/auth/local/strategies/UserLocalStrategy";
import {
    CustomerOauthStrategy
} from "@config/auth/oauth/strategies/CustomerOauthStrategy";
import {
    ReviewerOauthStrategy
} from "@config/auth/oauth/strategies/ReviewerOauthStrategy";
import {
    UserOauthStrategy
} from "@config/auth/oauth/strategies/UserOauthStrategy";
import { ServiceManager } from "@config/ServiceManager";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LoggedInUser
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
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
import { VerifyCallback } from "jsonwebtoken";
import passport, { PassportStatic } from "passport";
import pino from "pino";

const logger: pino.Logger = createLogger(module);
dotenv.config();

/**
 * The Login Manager class.
 * This class provides methods to connect and disconnect the login manager.
 */
export class LoginManager extends ServiceManager
{
    /**
     * The singleton instance of `LoginManager`.
     * @private
     */
    private static instance: LoginManager;

    /**
     * All strategies.
     * @private
     */
    private authStrategies: AuthStrategy[];

    /**
     * The services for each login type.
     * @private
     */
    private services: Map<LoginTypes, Service>;

    /**
     * Constructs a new instance of the `LoginManager` class.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LoginManager.getInstance() instead of new.");
        }

        this.authStrategies = [
            UserOauthStrategy.getInstance(),
            CustomerOauthStrategy.getInstance(),
            ReviewerOauthStrategy.getInstance(),
            UserLocalStrategy.getInstance(),
            CustomerLocalStrategy.getInstance()
        ];

        this.services = new Map<LoginTypes, Service>([
            [
                LoginTypes.USER_LOGIN,
                UserServiceImpl.getInstance()
            ],
            [
                LoginTypes.CUSTOMER_LOGIN,
                CustomerServiceImpl.getInstance()
            ],
            [
                LoginTypes.REVIEWER_LOGIN,
                ReviewerServiceImpl.getInstance()
            ]
        ]);
    }

    /**
     * Gets the single instance of the LoginManager class.
     * @returns The single instance of the LoginManager class.
     */
    public static getInstance(): LoginManager
    {
        if (!LoginManager.instance)
        {
            LoginManager.instance = new LoginManager(Enforce);
        }

        return LoginManager.instance;
    }

    /**
     * Connects the Login Manager by initializing Passport and setting up the Google OAuth and Local strategies.
     * This method configures Passport to use the Google OAuth 2.0 and Local strategies for authentication.
     * It also sets up the serialization and deserialization of user, customer, reviewer sessions.
     *
     * @returns {Promise<void>} A promise that resolves when the connection is established.
     */
    public async connect(): Promise<void>
    {
        return await new Promise((resolve: (value: (PromiseLike<void> | void)) => void): void =>
        {
            this.authStrategies.forEach((strategy: AuthStrategy): PassportStatic => passport.use(strategy.getStrategyName(), strategy.getStrategy()));

            passport.serializeUser((user: IAuthUserPayload, done: VerifyCallback): void => done(null, user));

            passport.deserializeUser(async (user: IAuthUserPayload, done: VerifyCallback): Promise<void> => await this.deserializeUser(user, done));

            resolve();
        });
    }

    /**
     * Disconnects the Auth Manager by removing all strategies from Passport.
     * This method removes all strategies from Passport.
     *
     * @returns {Promise<void>} A promise that resolves when the disconnection is complete.
     */
    public gracefulStop(): Promise<void>
    {
        return new Promise((resolve: (value: (PromiseLike<void> | void)) => void): void =>
        {
            this.authStrategies.forEach((strategy: AuthStrategy): void =>
            {
                passport.unuse(strategy.getStrategyName());
            });

            resolve();
        });
    }

    /**
     * Deserializes the user session.
     * This method fetches the user entity from the database based on the user payload.
     *
     * @param user - The user payload.
     * @param done - The callback function to call when deserialization is complete.
     */
    private async deserializeUser(user: IAuthUserPayload, done: (err: any, user?: any) => void): Promise<void>
    {
        try
        {
            const { id, login_type } = user;
            const entity: LoggedInUser = <LoggedInUser> await this.services.get(login_type).fetchById({ id });
            done(null, entity);
        }
        catch (error)
        {
            logger.error(`Error during deserialization: ${error.message}`);
            done(error, null);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
