import { AuthStrategy } from "./AuthStrategy";
import {
    UserManagementServiceImpl
} from "../../../../modules/user-management-service/services/impl/UserManagementServiceImpl";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import Config from "../../../system-config/Config";
import { IAuthConfig } from "../../../system-config/io/IAuthConfig";
import {
    IUser
} from "../../../../modules/user-management-service/services/io/IUser";
import pino from "pino";
import { createLogger } from "../../../../utils/logger/Log";
import {
    UserManagementService
} from "../../../../modules/user-management-service/services/UserManagementService";
import { LoginTypes } from "../../../../common/io/LoginTypes";
import { InstantiationError } from "../../../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

export class UserAuthStrategy implements AuthStrategy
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
    private static instance: UserAuthStrategy;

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
    public static getInstance(): UserAuthStrategy
    {
        if (!UserAuthStrategy.instance)
        {
            UserAuthStrategy.instance = new UserAuthStrategy(Enforce);
        }

        return UserAuthStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for user authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for user authentication.
     */
    public getGoogleStrategy(): GoogleStrategy
    {
        const authConfig: IAuthConfig = Config.getInstance().authConfig;

        return new GoogleStrategy({
            clientID: process.env.GOOGLE_CLIENT_ID || authConfig.clientId,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || authConfig.clientSecret,
            callbackURL: process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl,
            passReqToCallback: true
        }, async (req, accessToken, refreshToken, profile, done) =>
        {
            try
            {
                let user: IUser = await this.service.fetchByGoogleId({ google_id: profile.id }, false);

                if (!user)
                {
                    const email: string = profile.emails?.[0].value || "";
                    const existingUser: IUser = await this.service.fetchByEmail({ email }, false);

                    if (existingUser)
                    {
                        return done(null, false, { message: `Email ${email} is already associated with another account.` });
                    }

                    user = await this.service.create({
                        google_id: profile.id,
                        email,
                        first_name: profile.name.givenName,
                        last_name: profile.name.familyName,
                        profile_picture: profile.photos?.[0].value
                    });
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

    public getStrategyName(): string
    {
        return UserAuthStrategy.USER_STRATEGY;
    }
}

function Enforce(): void
{
}
