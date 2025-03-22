import { LoginTypes } from "@common/io/enum/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import {
    UserLocalStrategy
} from "@config/auth/local/strategies/UserLocalStrategy";
import {
    CustomerOauthStrategy
} from "@config/auth/oauth/strategies/CustomerOauthStrategy";
import {
    ReviewerOauthStrategy
} from "@config/auth/oauth/strategies/ReviewerOauthStrategy";
import {
    UserOauthStrategy
} from "@config/auth/oauth/strategies/UserOauthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import {
    AuthConstants
} from "@modules/auth-service/controllers/io/AuthConstants";

describe("AuthConfig", (): void =>
{
    let authConfig: AuthConfig;

    beforeEach((): void =>
    {
        authConfig = AuthConfig.getInstance();
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): void =>
        {
            new AuthConfig((): void =>
            {
            });
        }).toThrow(new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthConfig.getInstance() instead of new."));
    });

    it("should return the same instance for multiple calls to getInstance", (): void =>
    {
        const instance1: AuthConfig = AuthConfig.getInstance();
        const instance2: AuthConfig = AuthConfig.getInstance();

        expect(instance1).toBe(instance2);
    });

    it("should return auth config with correct strategies", (): void =>
    {
        const config = authConfig.authConfig();
        const oauthStrategies: Map<string, AuthStrategy> = config.get(AuthConstants.OAUTH);
        const localStrategies: Map<string, AuthStrategy> = config.get(AuthConstants.LOCAL);

        expect(config.has(AuthConstants.OAUTH)).toBe(true);
        expect(config.has(AuthConstants.LOCAL)).toBe(true);

        const oauthLoginTypes: LoginTypes[] = [
            LoginTypes.USER_LOGIN,
            LoginTypes.CUSTOMER_LOGIN,
            LoginTypes.REVIEWER_LOGIN
        ];
        const localLoginTypes: LoginTypes[] = [
            LoginTypes.USER_LOGIN,
            LoginTypes.CUSTOMER_LOGIN
        ];

        oauthLoginTypes.forEach((loginType: LoginTypes): void =>
        {
            expect(oauthStrategies.has(loginType)).toBe(true);
            expect(oauthStrategies.get(loginType)).toHaveProperty("service");

            let expectedOauthStrategy: any;

            if (loginType === LoginTypes.USER_LOGIN)
            {
                expectedOauthStrategy = UserOauthStrategy;
            }
            else if (loginType === LoginTypes.CUSTOMER_LOGIN)
            {
                expectedOauthStrategy = CustomerOauthStrategy;
            }
            else if (loginType === LoginTypes.REVIEWER_LOGIN)
            {
                expectedOauthStrategy = ReviewerOauthStrategy;
            }

            expect(oauthStrategies.get(loginType)).toBeInstanceOf(expectedOauthStrategy);
        });

        localLoginTypes.forEach((loginType: LoginTypes): void =>
        {
            expect(localStrategies.has(loginType)).toBe(true);
            expect(localStrategies.get(loginType)).toHaveProperty("service");

            let expectedLocalStrategy: any;

            if (loginType === LoginTypes.USER_LOGIN)
            {
                expectedLocalStrategy = UserLocalStrategy;
            }
            else if (loginType === LoginTypes.CUSTOMER_LOGIN)
            {
                expectedLocalStrategy = CustomerLocalStrategy;
            }

            expect(localStrategies.get(loginType)).toBeInstanceOf(expectedLocalStrategy);
        });
    });
});
