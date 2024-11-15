import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { IAuthConfig } from "@config/system-config/io/IAuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import { IUser } from "@modules/user-management-service/services/io/IUser";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import {
    UserManagementService
} from "@modules/user-management-service/services/user/UserManagementService";
import { createLogger } from "@utils/logger/Log";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pino from "pino";
import Config from "../../../system-config/Config";

const logger: pino.Logger = createLogger(module);

/**
 * Strategy for authenticating users using Google authentication.
 */
export class UserGoogleAuthStrategy implements AuthStrategy
{
    /**
     * Login as User strategy name.
     * @private
     */
    private static readonly USER_STRATEGY: string = "USER_STRATEGY";

    /**
     * The singleton instance of `UserAuthStrategy`.
     * @private
     */
    private static instance: UserGoogleAuthStrategy;

    /**
     * The UserManagementService instance.
     * @private
     */
    private service: UserManagementService;

    /**
     * Constructs a new UserAuthStrategy instance.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserAuthStrategy.getInstance() instead of new.");
        }

        this.service = UserManagementServiceImpl.getInstance();
    }

    /**
     * Returns the singleton instance of UserAuthStrategy.
     *
     * @returns The singleton instance of UserAuthStrategy.
     */
    public static getInstance(): UserGoogleAuthStrategy
    {
        if (!UserGoogleAuthStrategy.instance)
        {
            UserGoogleAuthStrategy.instance = new UserGoogleAuthStrategy(Enforce);
        }

        return UserGoogleAuthStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for user authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for user authentication.
     */
    public getStrategy(): GoogleStrategy
    {
        const authConfig: IAuthConfig = Config.getInstance().authConfig;

        return new GoogleStrategy({
            clientID: process.env.GOOGLE_CLIENT_ID || authConfig.clientId,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || authConfig.clientSecret,
            callbackURL: `${process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl}?login_type=${LoginTypes.USER_LOGIN}`
        }, async (accessToken, refreshToken, profile, done) =>
        {
            try
            {
                let user: IUser = await this.service.fetchByGoogleId({ google_id: profile.id }, false);

                if (!user)
                {
                    const email: string = profile.emails?.[0].value || "";
                    user = await this.service.fetchByEmail({ email });

                    if (!user)
                    {
                        return done(null, false, { message: `User account with email ${email} not found. Please contact your administrator.` });
                    }

                    if (!user.google_id || user.google_id !== profile.id)
                    {
                        user = await this.service.update({
                            id: user.user_id,
                            google_id: profile.id,
                            profile_picture: profile.photos?.[0].value
                        });
                    }
                }

                done(null, {
                    id: user.user_id,
                    login_type: LoginTypes.USER_LOGIN
                });
            }
            catch (error)
            {
                logger.error("Error during Google authentication:", error.message);
                done(error);
            }
        });
    }

    /**
     * Returns the strategy name.
     *
     * @returns The strategy name.
     */
    public getStrategyName(): string
    {
        return UserGoogleAuthStrategy.USER_STRATEGY;
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
