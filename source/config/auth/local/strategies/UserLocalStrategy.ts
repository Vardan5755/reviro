import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import {
    LoginDataValidator
} from "@modules/authentication-management-service/controllers/validator/LoginDataValidator";
import { IUser } from "@modules/user-management-service/services/io/IUser";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import {
    UserManagementService
} from "@modules/user-management-service/services/user/UserManagementService";

import { createLogger } from "@utils/logger/Log";
import bcrypt from "bcrypt";
import { ValidationResult } from "joi";
import { Strategy as LocalStrategy } from "passport-local";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Strategy for authenticating users using local authentication.
 */
export class UserLocalStrategy implements AuthStrategy
{
    /**
     * Login as Customer strategy name.
     * @private
     */
    private static readonly USER_LOCAL_STRATEGY: string = "USER_LOCAL_STRATEGY";

    /**
     * The singleton instance of `UserLocalStrategy`.
     * @private
     */
    private static instance: UserLocalStrategy;

    /**
     * The UserManagementService instance.
     * @private
     */
    private service: UserManagementService;

    /**
     * Constructs a new UserLocalStrategy instance.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserLocalStrategy.getInstance() instead of new.");
        }

        this.service = UserManagementServiceImpl.getInstance();
    }

    /**
     * Returns the singleton instance of UserLocalStrategy.
     *
     * @returns The singleton instance of UserLocalStrategy.
     */
    public static getInstance(): UserLocalStrategy
    {
        if (!UserLocalStrategy.instance)
        {
            UserLocalStrategy.instance = new UserLocalStrategy(Enforce);
        }

        return UserLocalStrategy.instance;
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
                .then((user: IUser): void =>
                {
                    if (!user)
                    {
                        return done(null, false, { message: "Incorrect email or password" });
                    }

                    bcrypt.compare(validation.value.password, user.password, (err: Error, res: boolean) =>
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
                            id: user.user_id,
                            login_type: LoginTypes.USER_LOGIN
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
        return UserLocalStrategy.USER_LOCAL_STRATEGY;
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
