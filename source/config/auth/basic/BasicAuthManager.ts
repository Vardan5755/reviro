import { ServiceManager } from "../../ServiceManager";
import dotenv from "dotenv";
import passport from "passport";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
// import Config from "../../system-config/Config";
// import { IAuthConfig } from "../../system-config/io/IAuthConfig";
import { Strategy as LocalStrategy } from "passport-local";
import {
    CustomerManagementService
} from "../../../modules/customer-management-service/services/CustomerManagementService";
import bcrypt from "bcrypt";
import { ICustomer } from "../../../modules/customer-management-service/services/io/ICustomer";
import {
    LoginDataValidator
} from "../../../modules/authentication-management-service/controllers/validator/LoginDataValidator";
import { ValidationResult } from "joi";

const logger: pino.Logger = createLogger(module);
dotenv.config();

export class BasicAuthManager extends ServiceManager
{
    private static instance: BasicAuthManager;
    private service: CustomerManagementService;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use BasicAuthManager.getInstance() instead of new.");
        }

        this.service = CustomerManagementService.getInstance();
    }

    /**
     * Gets the single instance of the BasicAuthManager class.
     * @returns The single instance of the BasicAuthManager class.
     */
    public static getInstance(): BasicAuthManager
    {
        if (!BasicAuthManager.instance)
        {
            BasicAuthManager.instance = new BasicAuthManager(Enforce);
        }

        return BasicAuthManager.instance;
    }

    /**
     * Connects the Basic Auth Manager by initializing Passport and setting up the Local strategy.
     * This method configures Passport to use the Local strategy for authentication.
     *
     * @returns {Promise<void>} A promise that resolves when the connection is established.
     */
    public async connect(): Promise<void>
    {
        passport.use(new LocalStrategy({
            usernameField: "email"
        }, async (email: string, password: string, done): Promise<void> =>
        {
            const validation: ValidationResult = LoginDataValidator.validateLoginRequestBody({ email, password });

            if (validation.error)
            {
                return done(validation.error);
            }

            this.service.getCustomerByEmail({ email })
                .then((customer: ICustomer) =>
                {
                    if (!customer)
                    {
                        return done(null, false, { message: "Incorrect email." });
                    }

                    bcrypt.compare(password, customer.password, (err: Error, res: boolean) =>
                    {
                        if (err)
                        {
                            return done(err);
                        }

                        if (!res)
                        {
                            return done(null, false, { message: "Incorrect password." });
                        }

                        return done(null, customer);
                    });
                })
                .catch((error) =>
                {
                    logger.error("Error during login:", error.message);

                    return done(error);
                });
        }));

        passport.serializeUser((customer: ICustomer, done) =>
        {
            done(null, customer.customer_id);
        });

        passport.deserializeUser(async (customer_id: string, done) =>
        {
            try
            {
                const customer: ICustomer = await this.service.getCustomerById({ customer_id });
                done(null, customer);
            }
            catch (error)
            {
                done(error, null);
            }
        });
    }

    public gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }
}

function Enforce(): void
{
}
