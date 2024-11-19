import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import {
    UserLocalStrategy
} from "@config/auth/local/strategies/UserLocalStrategy";
import {
    CustomerGoogleAuthStrategy
} from "@config/auth/sso/strategies/CustomerGoogleAuthStrategy";
import {
    ReviewerGoogleAuthStrategy
} from "@config/auth/sso/strategies/ReviewerGoogleAuthStrategy";
import {
    UserGoogleAuthStrategy
} from "@config/auth/sso/strategies/UserGoogleAuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";

export class AuthConfig
{
    /**
     * The singleton instance of `AuthConfig`.
     * @private
     */
    private static instance: AuthConfig;

    /**
     * Constructs a new AuthConfig instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthConfig.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of AuthConfig.
     *
     * @returns The singleton instance of AuthConfig.
     */
    public static getInstance(): AuthConfig
    {
        if (!AuthConfig.instance)
        {
            AuthConfig.instance = new AuthConfig(Enforce);
        }

        return AuthConfig.instance;
    }

    public authConfig(): Map<AuthConstants, Map<string, AuthStrategy>>
    {
        return new Map<AuthConstants, Map<string, AuthStrategy>>([
            [
                AuthConstants.OAUTH,
                new Map<string, AuthStrategy>([
                    [
                        LoginTypes.USER_LOGIN,
                        UserGoogleAuthStrategy.getInstance()
                    ],
                    [

                        LoginTypes.CUSTOMER_LOGIN,
                        CustomerGoogleAuthStrategy.getInstance()
                    ],
                    [
                        LoginTypes.REVIEWER_LOGIN,
                        ReviewerGoogleAuthStrategy.getInstance()
                    ]
                ])
            ],
            [
                AuthConstants.LOCAL,
                new Map<string, AuthStrategy>([
                    [
                        LoginTypes.USER_LOGIN,
                        UserLocalStrategy.getInstance()
                    ],
                    [
                        LoginTypes.CUSTOMER_LOGIN,
                        CustomerLocalStrategy.getInstance()
                    ]
                ])
            ]
        ]);
    }
}

function Enforce(): void
{
}
