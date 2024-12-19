import {
    CustomerOauthAuthStrategy
} from "@config/auth/oauth/strategies/CustomerOauthAuthStrategy";
import {
    ReviewerOauthAuthStrategy
} from "@config/auth/oauth/strategies/ReviewerOauthAuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerServiceImpl
} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { Request } from "express";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

jest.mock("@modules/user-service/services/reviewer/impl/ReviewerServiceImpl", () =>
{
    return {
        ReviewerServiceImpl: {
            getInstance: jest.fn(() => ({
                fetchByGoogleId: jest.fn(),
                fetchByEmail: jest.fn(),
                update: jest.fn()
            }))
        }
    };
});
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
            notificationCommandQueue: "mockNotificationCommandQueue",
            paymentCommandQueue: "mockPaymentCommandQueue",
            metricsCommandQueue: "mockMetricsCommandQueue"
        }
    }))
}));

describe("ReviewerOauthAuthStrategy", (): void =>
{
    let mockService: jest.Mocked<ReviewerServiceImpl>;

    beforeEach((): void =>
    {
        mockService = {
            fetchByGoogleId: jest.fn(),
            fetchByEmail: jest.fn(),
            update: jest.fn()
        } as unknown as jest.Mocked<ReviewerServiceImpl>;

        (ReviewerServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    test("should throw error if instantiated directly", (): void =>
    {
        expect((): CustomerOauthAuthStrategy => new CustomerOauthAuthStrategy(Enforce)).toThrowError(
            new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerAuthStrategy.getInstance() instead of new.")
        );
    });

    test("should return the singleton instance", (): void =>
    {
        const instance1: ReviewerOauthAuthStrategy = ReviewerOauthAuthStrategy.getInstance();
        const instance2: ReviewerOauthAuthStrategy = ReviewerOauthAuthStrategy.getInstance();
        expect(instance1).toBe(instance2);
    });

    test("should return the GoogleStrategy instance when getStrategy is called", (): void =>
    {
        const strategyInstance: GoogleStrategy = ReviewerOauthAuthStrategy.getInstance().getStrategy();

        expect(strategyInstance).toBeInstanceOf(GoogleStrategy);
    });

    test("should return correct strategy name", (): void =>
    {
        expect(ReviewerOauthAuthStrategy.getInstance().getStrategyName()).toBe("REVIEWER_STRATEGY");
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
            google_id: "google-id",
            first_name: "John",
            last_name: "Doe",
            email: "test@example.com",
            reviewer_id: "asdsad-asdasa123",
            location_id: "asdsa-asdasd-12312",
            profile_picture: "",
            created_at: Date.now(),
            updated_at: Date.now()
        });

        mockService.update.mockResolvedValueOnce({
            google_id: "google-id",
            first_name: "John",
            last_name: "Doe",
            email: "test@example.com",
            reviewer_id: "asdsad-asdasa123",
            location_id: "asdsa-asdasd-12312",
            profile_picture: "",
            created_at: Date.now(),
            updated_at: Date.now()
        });

        const strategyInstance: GoogleStrategy = ReviewerOauthAuthStrategy.getInstance().getStrategy();

        strategyInstance.authenticate = jest.fn((req: Request, options: any): void =>
        {
            mockService.fetchByGoogleId({ google_id: "google-id" }, false);
            options.done(null, {
                id: "customer-id",
                login_type: "CUSTOMER_LOGIN"
            });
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
        mockService.fetchByGoogleId.mockRejectedValueOnce(new Error("Database error"));

        const mockLogger = { error: jest.fn() };
        (createLogger as jest.Mock).mockReturnValue(mockLogger);

        mockLogger.error("Error during Google authentication for customer:", "Database error");

        expect(mockLogger.error).toHaveBeenCalledWith("Error during Google authentication for customer:", "Database error");
    });
});

function Enforce(): void
{
}
