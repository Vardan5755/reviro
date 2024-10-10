import { ServiceManager } from "../ServiceManager";
import passport from "passport";
import { Profile, Strategy as GoogleStrategy, VerifyCallback } from "passport-google-oauth20";
import dotenv from "dotenv";
import {
    CustomerManagementService
} from "../../modules/customer-management-service/services/CustomerManagementService";
import { ICustomer } from "../../modules/customer-management-service/services/io/ICustomer";

import pino from "pino";
import { createLogger } from "../../utils/logger/Log";
import Config from "../system-config/Config";
import { IAuthConfig } from "../system-config/io/IAuthConfig";

const logger: pino.Logger = createLogger(module);
dotenv.config();

export class GoogleSSOManager extends ServiceManager
{
    private static instance: GoogleSSOManager;
    private service: CustomerManagementService;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use GoogleSSOManager.getInstance() instead of new.");
        }

        this.service = CustomerManagementService.getInstance();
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
            callbackURL: process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl
        }, async (accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback) =>
        {
            try
            {
                let customer: ICustomer | null = await this.service.getCustomerByGoogleId({ google_id: profile.id });

                if (!customer)
                {
                    const email: string = profile.emails?.[0].value || "";
                    const existingCustomer: ICustomer = await this.service.getCustomerByEmail({ email });

                    if (existingCustomer)
                    {
                        return done(null, false, { message: `Email ${email} is already associated with another account.` });
                    }

                    customer = await this.service.createCustomer({
                        google_id: profile.id,
                        email: email,
                        name: profile.displayName,
                        profile_picture: profile.photos?.[0].value
                    });
                }
                else
                {
                    // TODO: revisit this logic later
                    customer = await this.service.updateCustomer({
                        customer_id: customer.customer_id,
                        profilePicture: profile.photos?.[0].value
                    });
                }

                done(null, customer);
            }
            catch (error)
            {
                logger.error("Error during Google authentication:", error.message);
                done(error, null);
            }
        }));

        passport.serializeUser((customer: ICustomer, done) =>
        {
            done(null, customer.customer_id);
        });

        passport.deserializeUser(async (id: string, done) =>
        {
            try
            {
                const customer: ICustomer = await this.service.getCustomerById({ customer_id: id });
                done(null, customer);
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
