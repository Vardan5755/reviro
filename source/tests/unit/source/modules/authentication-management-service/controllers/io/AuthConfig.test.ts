import { AuthConfig } from "@modules/authentication-management-service/controllers/io/AuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import { AuthConstants } from "@modules/authentication-management-service/controllers/io/AuthConstants";
import { LoginTypes } from "@common/io/LoginTypes";
import { UserLocalStrategy } from "@config/auth/local/strategies/UserLocalStrategy";
import { CustomerLocalStrategy } from "@config/auth/local/strategies/CustomerLocalStrategy";
import { UserOauthStrategy } from "@config/auth/oauth/strategies/UserOauthStrategy";
import { CustomerOauthAuthStrategy } from "@config/auth/oauth/strategies/CustomerOauthAuthStrategy";
import { ReviewerOauthAuthStrategy } from "@config/auth/oauth/strategies/ReviewerOauthAuthStrategy";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";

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
                expectedOauthStrategy = CustomerOauthAuthStrategy;
            }
            else if (loginType === LoginTypes.REVIEWER_LOGIN)
            {
                expectedOauthStrategy = ReviewerOauthAuthStrategy;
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
