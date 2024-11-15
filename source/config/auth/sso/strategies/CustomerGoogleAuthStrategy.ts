import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { IAuthConfig } from "@config/system-config/io/IAuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerManagementService
} from "@modules/user-management-service/services/customer/CustomerManagementService";
import {
    CustomerManagementServiceImpl
} from "@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl";
import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pino from "pino";
import Config from "../../../system-config/Config";

const logger: pino.Logger = createLogger(module);

/**
 * Strategy for authenticating customers using Google authentication.
 */
export class CustomerGoogleAuthStrategy implements AuthStrategy
{
    /**
     * Login as Customer strategy name.
     * @private
     */
    private static readonly CUSTOMER_STRATEGY: string = "CUSTOMER_STRATEGY";

    /**
     * The singleton instance of `UserAuthStrategy`.
     * @private
     */
    private static instance: CustomerGoogleAuthStrategy;

    /**
     * The CustomerManagementService instance.
     * @private
     */
    private service: CustomerManagementService;

    /**
     * Constructs a new CustomerAuthStrategy instance.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerAuthStrategy.getInstance() instead of new.");
        }

        this.service = CustomerManagementServiceImpl.getInstance();
    }

    /**
     * Returns the singleton instance of CustomerAuthStrategy.
     *
     * @returns The singleton instance of CustomerAuthStrategy.
     */
    public static getInstance(): CustomerGoogleAuthStrategy
    {
        if (!CustomerGoogleAuthStrategy.instance)
        {
            CustomerGoogleAuthStrategy.instance = new CustomerGoogleAuthStrategy(Enforce);
        }

        return CustomerGoogleAuthStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for customer authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for customer authentication.
     */
    public getStrategy(): GoogleStrategy
    {
        const authConfig: IAuthConfig = Config.getInstance().authConfig;

        return new GoogleStrategy({
            clientID: process.env.GOOGLE_CLIENT_ID || authConfig.clientId,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || authConfig.clientSecret,
            callbackURL: `${process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl}?login_type=${LoginTypes.CUSTOMER_LOGIN}`
        }, async (accessToken, refreshToken, profile, done) =>
        {
            try
            {
                let customer: ICustomer = await this.service.fetchByGoogleId({ google_id: profile.id }, false);

                if (!customer)
                {
                    const email: string = profile.emails?.[0].value || "";
                    customer = await this.service.fetchByEmail({ email });

                    if (!customer)
                    {
                        return done(null, false, { message: `Customer account with email ${email} not found. Please contact your administrator.` });
                    }

                    if (!customer.google_id || customer.google_id !== profile.id)
                    {
                        customer = await this.service.update({
                            id: customer.customer_id,
                            google_id: profile.id,
                            profile_picture: profile.photos?.[0].value
                        });
                    }
                }

                done(null, {
                    id: customer.customer_id,
                    login_type: LoginTypes.CUSTOMER_LOGIN
                });
            }
            catch (error)
            {
                logger.error("Error during Google authentication for customer:", error.message);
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
        return CustomerGoogleAuthStrategy.CUSTOMER_STRATEGY;
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
