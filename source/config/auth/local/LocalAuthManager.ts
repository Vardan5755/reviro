import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/AuthStrategy";
import { IAuthUserPayload } from "@config/auth/io/IAuth";
import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import {
    UserLocalStrategy
} from "@config/auth/local/strategies/UserLocalStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LoggedInUser
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";
import {
    CustomerManagementServiceImpl
} from "@modules/customer-management-service/services/impl/CustomerManagementServiceImpl";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/impl/UserManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import { VerifyCallback } from "jsonwebtoken";
import passport from "passport";
import pino from "pino";
import { ServiceManager } from "../../ServiceManager";

const logger: pino.Logger = createLogger(module);
dotenv.config();

/**
 * Manager class for handling basic authentication.
 */
export class LocalAuthManager extends ServiceManager
{
    /**
     * The singleton instance of `BasicAuthManager`.
     */
    private static instance: LocalAuthManager;

    /**
     * The Google OAuth strategies.
     * @private
     */
    private authStrategies: AuthStrategy[];

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BasicAuthManager.getInstance() instead of new.");
        }

        this.authStrategies = [
            UserLocalStrategy.getInstance(),
            CustomerLocalStrategy.getInstance()
        ];
    }

    /**
     * Gets the single instance of the BasicAuthManager class.
     * @returns The single instance of the BasicAuthManager class.
     */
    public static getInstance(): LocalAuthManager
    {
        if (!LocalAuthManager.instance)
        {
            LocalAuthManager.instance = new LocalAuthManager(Enforce);
        }

        return LocalAuthManager.instance;
    }

    /**
     * Connects the Basic Auth Manager by initializing Passport and setting up the Local strategy.
     * This method configures Passport to use the Local strategy for authentication.
     *
     * @returns {Promise<void>} A promise that resolves when the connection is established.
     */
    public async connect(): Promise<void>
    {
        return await new Promise((resolve, reject) =>
        {
            this.authStrategies.forEach((strategy: AuthStrategy) => passport.use(strategy.getStrategyName(), strategy.getGoogleStrategy()));

            passport.serializeUser((user: IAuthUserPayload, done: VerifyCallback) => done(null, user));

            passport.deserializeUser(async (user: IAuthUserPayload, done: VerifyCallback) => await this.deserializeUser(user, done));

            resolve();
        });
    }

    /**
     * Disconnects the Basic Auth Manager by removing the Local strategy from Passport.
     *
     * @returns {Promise<void>} A promise that resolves when the disconnection is complete
     */
    public gracefulStop(): Promise<void>
    {
        return new Promise((resolve) =>
        {
            this.authStrategies.forEach((strategy: AuthStrategy) =>
            {
                passport.unuse(strategy.getStrategyName());
            });

            resolve();
        });
    }

    /**
     * Deserializes a user session.
     *
     * @param user - The user session to deserialize.
     * @param done - The callback to execute upon completion.
     */
    private async deserializeUser(user: IAuthUserPayload, done: (err: any, user?: any) => void)
    {
        try
        {
            const { id, login_type } = user;
            const entity: LoggedInUser =
                login_type === LoginTypes.USER_LOGIN
                    ? await UserManagementServiceImpl.getInstance().fetchById({ id })
                    : await CustomerManagementServiceImpl.getInstance().fetchById(id);

            done(null, entity);
        }
        catch (error)
        {
            logger.error("Error during deserialization:", error);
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
