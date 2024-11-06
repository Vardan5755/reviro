import { LoginTypes } from "../../../../common/io/LoginTypes";
import {
    CustomerManagementServiceImpl
} from "../../../../modules/customer-management-service/services/impl/CustomerManagementServiceImpl";
import { AuthStrategy } from "./AuthStrategy";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import Config from "../../../system-config/Config";
import { IAuthConfig } from "../../../system-config/io/IAuthConfig";
import pino from "pino";
import { createLogger } from "../../../../utils/logger/Log";
import {
    CustomerManagementService
} from "../../../../modules/customer-management-service/services/CustomerManagementService";
import {
    ICustomer
} from "../../../../modules/customer-management-service/services/io/ICustomer";
import { InstantiationError } from "../../../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

export class CustomerAuthStrategy implements AuthStrategy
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
    private static instance: CustomerAuthStrategy;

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
    public static getInstance(): CustomerAuthStrategy
    {
        if (!CustomerAuthStrategy.instance)
        {
            CustomerAuthStrategy.instance = new CustomerAuthStrategy(Enforce);
        }

        return CustomerAuthStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for customer authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for customer authentication.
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
                const email: string = profile.emails?.[0].value || "";
                let customer: ICustomer = await this.service.fetchByEmail({ email });

                if (!customer)
                {
                    return done(null, false, { message: "Customer account not found. Please contact your administrator." });
                }

                if (!customer.google_id)
                {
                    customer = await this.service.update({
                        id: customer.customer_id,
                        google_id: profile.id
                    });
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

    public getStrategyName(): string
    {
        return CustomerAuthStrategy.CUSTOMER_STRATEGY;
    }
}

function Enforce(): void
{
}
