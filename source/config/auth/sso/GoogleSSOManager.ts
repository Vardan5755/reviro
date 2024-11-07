import { LoginTypes } from "@common/io/LoginTypes";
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
import { AuthStrategy } from "source/config/auth/AuthStrategy";
import { ServiceManager } from "../../ServiceManager";
import { IAuthUserPayload } from "../io/IAuth";
import { CustomerAuthStrategy } from "./strategies/CustomerAuthStrategy";
import { UserAuthStrategy } from "./strategies/UserAuthStrategy";

const logger: pino.Logger = createLogger(module);
dotenv.config();

export class GoogleSSOManager extends ServiceManager
{
    /**
     * The singleton instance of `GoogleSSOManager`.
     * @private
     */
    private static instance: GoogleSSOManager;

    /**
     * The Google OAuth strategies.
     * @private
     */
    private authStrategies: AuthStrategy[];

    /**
     * Constructs a new instance of the `GoogleSSOManager` class.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GoogleSSOManager.getInstance() instead of new.");
        }

        this.authStrategies = [
            UserAuthStrategy.getInstance(),
            CustomerAuthStrategy.getInstance()
        ];
    }

    /**
     * Gets the single instance of the GoogleSSOManager class.
     * @returns The single instance of the GoogleSSOManager class.
     */
    public static getInstance(): GoogleSSOManager
    {
        if (!GoogleSSOManager.instance)
        {
            GoogleSSOManager.instance = new GoogleSSOManager(Enforce);
        }

        return GoogleSSOManager.instance;
    }

    /**
     * Connects the Google SSO Manager by initializing Passport and setting up the Google OAuth strategy.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     * It also sets up the serialization and deserialization of user sessions.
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
     * Disconnects the Google SSO Manager by removing the Google OAuth strategy from Passport.
     * This method removes the Google OAuth 2.0 strategy from Passport.
     *
     * @returns {Promise<void>} A promise that resolves when the disconnection is complete.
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
     * Deserializes the user session.
     * This method fetches the user entity from the database based on the user payload.
     *
     * @param user - The user payload.
     * @param done - The callback function to call when deserialization is complete.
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

function Enforce(): void
{
}
