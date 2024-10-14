import { ServiceManager } from "../ServiceManager";
import passport from "passport";
import { Profile, Strategy as GoogleStrategy, VerifyCallback } from "passport-google-oauth20";
import dotenv from "dotenv";

import pino from "pino";
import { createLogger } from "../../utils/logger/Log";
import Config from "../system-config/Config";
import { IAuthConfig } from "../system-config/io/IAuthConfig";
import { IUser } from "../../modules/user-management-service/services/io/IUser";
import { UserManagementService } from "../../modules/user-management-service/services/UserManagementService";

const logger: pino.Logger = createLogger(module);
dotenv.config();

export class GoogleSSOManager extends ServiceManager
{
    private static instance: GoogleSSOManager;
    private service: UserManagementService;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use GoogleSSOManager.getInstance() instead of new.");
        }

        this.service = UserManagementService.getInstance();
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
    protected async connect(): Promise<void>
    {
        const authConfig: IAuthConfig = Config.getInstance().authConfig;
        passport.use(new GoogleStrategy({
            clientID: process.env.GOOGLE_CLIENT_ID || authConfig.clientId,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || authConfig.clientSecret,
            callbackURL: process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl,
            passReqToCallback: true
        }, async (req, accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback) =>
        {
            try
            {
                let user: IUser | null = await this.service.getUserByGoogleId({ google_id: profile.id });

                if (!user)
                {
                    const email: string = profile.emails?.[0].value || "";
                    const existingUser: IUser = await this.service.getUserByEmail({ email });

                    if (existingUser)
                    {
                        return done(null, false, { message: `Email ${email} is already associated with another account.` });
                    }

                    user = await this.service.createUser({
                        google_id: profile.id,
                        email: email,
                        first_name: profile.name.givenName,
                        last_name: profile.name.familyName,
                        profile_picture: profile.photos?.[0].value
                    });
                }
                else
                {
                    user = await this.service.getUserById({ id: user.user_id });
                }

                done(null, user);
            }
            catch (error)
            {
                logger.error("Error during Google authentication:", error.message);
                done(error, null);
            }
        }));

        passport.serializeUser((user: IUser, done) =>
        {
            done(null, user.user_id);
        });

        passport.deserializeUser(async (id: string, done) =>
        {
            try
            {
                const user: IUser = await this.service.getUserById({ id });
                done(null, user);
            }
            catch (error)
            {
                done(error, null);
            }
        });
    }

    protected gracefulStop(): Promise<void>
    {
        throw new Error("Method not implemented.");
    }
}

function Enforce(): void
{
}
