import { CustomerOauthStrategy } from "@config/auth/oauth/strategies/CustomerOauthStrategy";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { Strategy } from "passport";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("bcrypt");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    }),
}));

const logger: pino.Logger = createLogger(module);

describe("CustomerOauthStrategy", (): void => {
    let strategy: CustomerOauthStrategy;
    let mockCustomerService: jest.Mocked<CustomerServiceImpl>;
    let mockCustomer = { customer_id: 1, password: "hashedPassword" };

    beforeEach((): void => {
        mockCustomerService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer),
            fetchByGoogleId: jest.fn().mockResolvedValue(mockCustomer),
            update: jest.fn().mockResolvedValue(mockCustomer),
        } as unknown as jest.Mocked<CustomerServiceImpl>;

        jest.spyOn(CustomerServiceImpl, "getInstance").mockReturnValue(mockCustomerService);

        strategy = CustomerOauthStrategy.getInstance();
    });

    afterEach(():void => {
        jest.resetAllMocks();
        jest.restoreAllMocks();
        (CustomerOauthStrategy as any).instance = null;
    });

    it("should authenticate successfully with correct credentials", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "password123",
            },
        };

        const localStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, "test@example.com", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: 1,
            login_type: "CUSTOMER_LOGIN",
        });

        expect(mockCustomerService.fetchByGoogleId).toHaveBeenCalled();
    });

    it("should handle case where user is found by email and update Google ID", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockProfile = {
            id: "google-profile-id",
            emails: [{ value: "test@example.com" }],
            photos: [{ value: "profile-picture-url" }],
        };

        jest.spyOn(mockCustomerService, "fetchByGoogleId").mockResolvedValue(null);

        const mockCustomer = {
            google_id: "old-google-id",
            email: "test@example.com",
            first_name: "test",
            last_name: "test",
            customer_id:"1",
            gender:"male",
            landline_number:"asd",
            source_of_client:"reviro",
            lead_id:"asd",
            business_goals:["asd"],
            stripe_account:"reviro",
            responsible_sales_agent:"reviro",
            created_at:Date.now(),
            updated_at:Date.now(),
        };
        jest.spyOn(mockCustomerService, "fetchByEmail").mockResolvedValue(mockCustomer);

        const updatedCustomer = { ...mockCustomer, google_id: "google-profile-id", profile_picture: "profile-picture-url" };
        jest.spyOn(mockCustomerService, "update").mockResolvedValue(updatedCustomer);

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: updatedCustomer.customer_id,
            login_type: "CUSTOMER_LOGIN"
        });

        expect(mockCustomerService.fetchByGoogleId).toHaveBeenCalledWith({ google_id: mockProfile.id }, false);
        expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.emails[0].value });
        expect(mockCustomerService.update).toHaveBeenCalledWith({
            id: mockCustomer.customer_id,
            google_id: mockProfile.id,
            profile_picture: mockProfile.photos[0].value,
        });
    });

    it("should handle case where user is not found by email and return an error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockProfile = {
            id: "google-profile-id",
            emails: [{ value: "test@example.com" }],
            photos: [{ value: "profile-picture-url" }],
        };

        jest.spyOn(mockCustomerService, "fetchByGoogleId").mockResolvedValue(null);

        jest.spyOn(mockCustomerService, "fetchByEmail").mockResolvedValue(null);

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, {
            message: `Customer account with email ${mockProfile.emails[0].value} not found. Please contact your administrator.`
        });

        expect(mockCustomerService.fetchByGoogleId).toHaveBeenCalledWith({ google_id: mockProfile.id }, false);
        expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.emails[0].value });
    });

    it("should handle errors during Google authentication and call logger.error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockError = new Error("Test error");

        jest.spyOn(mockCustomerService, "fetchByGoogleId").mockRejectedValue(mockError);

        const mockProfile = {
            id: "google-profile-id",
            emails: [{ value: "test@example.com" }],
            photos: [{ value: "profile-picture-url" }],
        };

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn(
            "accessToken",
            "refreshToken",
            mockProfile,
            mockDone
        );

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining("Error during Google authentication for customer: Test error")
        );

        expect(mockDone).toHaveBeenCalledWith(mockError);
    });

    describe("constructor", (): void => {
        it("should throw InstantiationError if not using the getInstance method", (): void => {
            expect((): CustomerOauthStrategy => new CustomerOauthStrategy((): void => {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void => {
            expect(CustomerOauthStrategy.getInstance()).toBeInstanceOf(CustomerOauthStrategy);
        });
    });

    describe("getStrategyName", (): void => {
        it("should return strategy name", (): void => {
            expect(strategy.getStrategyName()).toBe("CUSTOMER_STRATEGY");
        });
    });
});
