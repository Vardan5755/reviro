import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import {
    LoginDataValidator
} from "@modules/authentication-management-service/controllers/validator/LoginDataValidator";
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
import bcrypt from "bcrypt";
import { ValidationResult } from "joi";
import { Strategy as LocalStrategy } from "passport-local";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Strategy for authenticating customers using local authentication.
 */
export class CustomerLocalStrategy implements AuthStrategy
{
    /**
     * Login as Customer strategy name.
     * @private
     */
    private static readonly CUSTOMER_LOCAL_STRATEGY: string = "CUSTOMER_LOCAL_STRATEGY";

    /**
     * The singleton instance of `CustomerLocalStrategy`.
     * @private
     */
    private static instance: CustomerLocalStrategy;

    /**
     * The CustomerManagementService instance.
     * @private
     */
    private service: CustomerManagementService;

    /**
     * Constructs a new CustomerLocalStrategy instance.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerLocalStrategy.getInstance() instead of new.");
        }

        this.service = CustomerManagementServiceImpl.getInstance();
    }

    /**
     * Returns the singleton instance of CustomerLocalStrategy.
     *
     * @returns The singleton instance of CustomerLocalStrategy.
     */
    public static getInstance(): CustomerLocalStrategy
    {
        if (!CustomerLocalStrategy.instance)
        {
            CustomerLocalStrategy.instance = new CustomerLocalStrategy(Enforce);
        }

        return CustomerLocalStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for customer authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for customer authentication.
     */
    public getStrategy(): LocalStrategy
    {
        return new LocalStrategy({
            usernameField: AuthConstants.EMAIL,
            passReqToCallback: true
        }, async (req, email: string, password: string, done): Promise<void> =>
        {
            const validation: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody({
                ...req.body,
                email,
                password
            });

            if (validation.error)
            {
                return done(validation.error);
            }

            this.service.fetchByEmail({ email: validation.value.email })
                .then((customer: ICustomer) =>
                {
                    if (!customer)
                    {
                        return done(null, false, { message: "Incorrect email or password" });
                    }

                    bcrypt.compare(validation.value.password, customer.password, (err: Error, res: boolean): void =>
                    {
                        if (err)
                        {
                            return done(err);
                        }

                        if (!res)
                        {
                            return done(null, false, { message: "Incorrect email or password" });
                        }

                        done(null, {
                            id: customer.customer_id,
                            login_type: LoginTypes.CUSTOMER_LOGIN
                        });
                    });
                })
                .catch((error) =>
                {
                    logger.error("Error during login:", error.message);

                    return done(error);
                });
        });
    }

    public getStrategyName(): string
    {
        return CustomerLocalStrategy.CUSTOMER_LOCAL_STRATEGY;
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
