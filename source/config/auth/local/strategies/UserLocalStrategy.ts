import { LoginTypes } from "@common/io/enum/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import { AuthConstants } from "@modules/auth-service/controllers/io/AuthConstants";
import { LoginDataValidator } from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { IUser } from "@modules/user-service/services/io/IUser";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { UserService } from "@modules/user-service/services/user/UserService";

import { createLogger } from "@utils/logger/Log";
import bcrypt from "bcryptjs";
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
     * The UserService instance.
     * @private
     */
    private service: UserService;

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

        this.service = UserServiceImpl.getInstance();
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
        }, async (_req, email: string, password: string, done): Promise<void> =>
        {
            const validation: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody({
                email,
                password
            });

            if (validation.error)
            {
                return done(new ValidationError(ValidationError.INPUT, validation.error.message));
            }

            this.service.fetchByEmail({ email: validation.value.email })
                .then((user: IUser): void =>
                {
                    if (!user)
                    {
                        return done(null, false, { message: "Incorrect email or password" });
                    }

                    if (!user.is_active)
                    {
                        return done(null, false, { message: "Can not login: User is inactive" });
                    }

                    bcrypt.compare(validation.value.password, user.password, (err: Error, res: boolean): void =>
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
                    logger.error(`Error during login: ${error.message}`);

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
