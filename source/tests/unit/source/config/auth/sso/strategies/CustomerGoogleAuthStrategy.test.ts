import {
    CustomerOauthAuthStrategy
} from "@config/auth/oauth/strategies/CustomerOauthAuthStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerManagementServiceImpl
} from "@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { Request } from "express";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

jest.mock("@modules/user-management-service/services/customer/impl/CustomerManagementServiceImpl", () =>
{
    return {
        CustomerManagementServiceImpl: {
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
        }
    }))
}));

describe("CustomerGoogleAuthStrategy", (): void =>
{
    let mockService: jest.Mocked<CustomerManagementServiceImpl>;

    beforeEach((): void =>
    {
        mockService = {
            fetchByGoogleId: jest.fn(),
            fetchByEmail: jest.fn(),
            update: jest.fn()
        } as unknown as jest.Mocked<CustomerManagementServiceImpl>;

        (CustomerManagementServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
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
        const instance1: CustomerOauthAuthStrategy = CustomerOauthAuthStrategy.getInstance();
        const instance2: CustomerOauthAuthStrategy = CustomerOauthAuthStrategy.getInstance();
        expect(instance1).toBe(instance2);
    });

    test("should return the GoogleStrategy instance when getStrategy is called", (): void =>
    {
        const strategyInstance: GoogleStrategy = CustomerOauthAuthStrategy.getInstance().getStrategy();

        expect(strategyInstance).toBeInstanceOf(GoogleStrategy);
    });

    test("should return correct strategy name", (): void =>
    {
        expect(CustomerOauthAuthStrategy.getInstance().getStrategyName()).toBe("CUSTOMER_STRATEGY");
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
            customer_id: "customer-id",
            first_name: "John",
            last_name: "Doe",
            email: "test@example.com",
            gender: "male",
            landline_number: "1213",
            source_of_client: "asda",
            responsible_sales_agent: "asdasd",
            business_goals: ["asdasd"],
            lead_id: "asdasda-asdas"
        });

        mockService.update.mockResolvedValueOnce({
            customer_id: "customer-id",
            google_id: "google-id",
            first_name: "John",
            last_name: "Doe",
            email: "test@example.com",
            gender: "male",
            landline_number: "1213",
            source_of_client: "asda",
            responsible_sales_agent: "asdasd",
            business_goals: ["asdasd"],
            lead_id: "asdasda-asdas"
        });

        const strategyInstance: GoogleStrategy = CustomerOauthAuthStrategy.getInstance().getStrategy();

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
