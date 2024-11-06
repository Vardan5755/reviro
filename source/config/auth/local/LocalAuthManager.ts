import { ServiceManager } from "../../ServiceManager";
import dotenv from "dotenv";
import passport from "passport";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { Strategy as LocalStrategy } from "passport-local";
import {
    CustomerManagementService
} from "../../../modules/customer-management-service/services/CustomerManagementService";
import bcrypt from "bcrypt";
import {
    ICustomer
} from "../../../modules/customer-management-service/services/io/ICustomer";
import {
    LoginDataValidator
} from "../../../modules/authentication-management-service/controllers/validator/LoginDataValidator";
import { ValidationResult } from "joi";
import {
    CustomerManagementServiceImpl
} from "../../../modules/customer-management-service/services/impl/CustomerManagementServiceImpl";
import {
    AuthProperties
} from "../../../modules/authentication-management-service/controllers/io/AuthProperties";
import { InstantiationError } from "../../../errors/InstantiationError";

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
     * The CustomerManagementService instance.
     */
    private readonly service: CustomerManagementService;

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

        this.service = CustomerManagementServiceImpl.getInstance();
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
        passport.use(new LocalStrategy({ usernameField: AuthProperties.EMAIL }, async (email: string, password: string, done): Promise<void> =>
        {
            const validation: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody({
                email,
                password
            });

            if (validation.error)
            {
                return done(validation.error);
            }

            this.service.fetchByEmail({ email })
                .then((customer: ICustomer) =>
                {
                    if (!customer)
                    {
                        return done(null, false, { message: "Incorrect email or password" });
                    }

                    bcrypt.compare(password, customer.password, (err: Error, res: boolean) =>
                    {
                        if (err)
                        {
                            return done(err);
                        }

                        if (!res)
                        {
                            return done(null, false, { message: "Incorrect email or password" });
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
                const customer: ICustomer = await this.service.fetchById({ customer_id });
                done(null, customer);
            }
            catch (error)
            {
                done(error, null);
            }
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
            passport.unuse("local");
            resolve();
        });
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
