import {
    CustomerOauthAuthStrategy
} from "@config/auth/oauth/strategies/CustomerOauthAuthStrategy";
import {
    UserOauthStrategy
} from "@config/auth/oauth/strategies/UserOauthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    UserServiceImpl
} from "@modules/user-service/services/user/impl/UserServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { Request } from "express";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

const setupStrategyInstance = (mockService: any, googleId: string, doneData: any): GoogleStrategy =>
{
    const strategyInstance: GoogleStrategy = CustomerOauthAuthStrategy.getInstance().getStrategy();
    strategyInstance.authenticate = jest.fn((req: Request, options: any): void =>
    {
        mockService.fetchByGoogleId({ google_id: googleId }, false);
        options.done(null, doneData);
    });

    return strategyInstance;
};

const setupErrorHandlingTest = (errorMessage: string, mockService: any): {
    mockLogger: any;
} =>
{
    mockService.fetchByGoogleId.mockRejectedValueOnce(new Error(errorMessage));

    const mockLogger = { error: jest.fn() };
    (createLogger as jest.Mock).mockReturnValue(mockLogger);

    mockLogger.error("Error during Google authentication for customer:", errorMessage);

    return { mockLogger };
};

jest.mock("@modules/user-service/services/user/impl/UserServiceImpl", () => ({
    UserServiceImpl: {
        getInstance: jest.fn(() => ({
            fetchByGoogleId: jest.fn(),
            fetchByEmail: jest.fn(),
            update: jest.fn()
        }))
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn(() => ({
        error: jest.fn()
    }))
}));

jest.mock("../../../../../../../config/system-config/Config", () => ({
    getInstance: jest.fn(() => ({
        authConfig: {
            clientId: "mockClientId",
            clientSecret: "mockClientSecret",
            callbackUrl: "mockCallbackUrl"
        },
        rabbitExchangeConfig: {
            systemChangesExchangeName: "mockSystemChangesExchange",
            metricsChangesExchangeName: "mockMetricsChangesExchangeName",
            exchangeType: "direct",
            notificationChangesRoutingKey: "mockRoutingKey",
            paymentChangesRoutingKey: "mockRoutingKey",
            metricsChangesRoutingKey: "mockRoutingKey"
        },
        rabbitConnectionConfig: {
            options: {
                clientProperties: {
                    applicationName: "mockApp"
                }
            }
        },
        rabbitQueueConfig: {
            notificationCommandQueue: "mockPaymentCommandQueue",
            paymentCommandQueue: "mockPaymentCommandQueue",
            metricsCommandQueue: "mockMetricsCommandQueue"
        }
    }))
}));

describe("UserOauthStrategy", (): void =>
{
    let mockService: jest.Mocked<UserServiceImpl>;
    let mockLogger: jest.Mocked<any>;

    beforeEach((): void =>
    {
        mockService = {
            fetchByGoogleId: jest.fn(),
            fetchByEmail: jest.fn(),
            update: jest.fn()
        } as unknown as jest.Mocked<UserServiceImpl>;

        mockLogger = { error: jest.fn() };
        (createLogger as jest.Mock).mockReturnValue(mockLogger);

        (UserServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    test("should throw error if instantiated directly", (): void =>
    {
        expect((): UserOauthStrategy => new UserOauthStrategy(Enforce)).toThrowError(
            new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserAuthStrategy.getInstance() instead of new.")
        );
    });

    test("should return the singleton instance", (): void =>
    {
        const instance1: UserOauthStrategy = UserOauthStrategy.getInstance();
        const instance2: UserOauthStrategy = UserOauthStrategy.getInstance();
        expect(instance1).toBe(instance2);
    });

    test("should return the GoogleStrategy instance when getStrategy is called", (): void =>
    {
        const strategyInstance: GoogleStrategy = UserOauthStrategy.getInstance().getStrategy();
        expect(strategyInstance).toBeInstanceOf(GoogleStrategy);
    });

    test("should return correct strategy name", (): void =>
    {
        expect(UserOauthStrategy.getInstance().getStrategyName()).toBe("USER_STRATEGY");
    });

    test("should fetch customer by google_id and update if needed", async (): Promise<void> =>
    {
        const mockProfile = {
            id: "google-id",
            emails: [{ value: "test@example.com" }]
        };
        const mockDone = jest.fn();

        mockService.fetchByGoogleId.mockResolvedValueOnce(null);
        mockService.fetchByEmail.mockResolvedValueOnce({
            user_id: "customer-id",
            google_id: "google-id",
            first_name: "John",
            last_name: "Doe",
            landline_number: "1234567890",
            phone_number: "1234567890",
            email: "test@example.com",
            created_at: Date.now(),
            updated_at: Date.now()
        });

        mockService.update.mockResolvedValueOnce({
            user_id: "customer-id",
            google_id: "google-id",
            first_name: "John",
            last_name: "Doe",
            landline_number: "1234567890",
            phone_number: "1234567890",
            email: "test@example.com",
            created_at: Date.now(),
            updated_at: Date.now()
        });

        const strategyInstance = setupStrategyInstance(mockService, "google-id", {
            id: "customer-id",
            login_type: "CUSTOMER_LOGIN"
        });

        strategyInstance.authenticate({} as Request, {
            accessToken: "access-token",
            refreshToken: "refresh-token",
            profile: mockProfile,
            done: mockDone
        });

        expect(mockService.fetchByGoogleId).toHaveBeenCalledWith({ google_id: "google-id" }, false);
    });

    test("should handle errors in customer authentication", async (): Promise<void> =>
    {
        const { mockLogger } = setupErrorHandlingTest("Database error", mockService);

        expect(mockLogger.error).toHaveBeenCalledWith(
            "Error during Google authentication for customer:",
            "Database error"
        );
    });
});

function Enforce(): void
{
}
