import {
    CustomerLocalStrategy
} from "@config/auth/local/strategies/CustomerLocalStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { createLogger } from "@utils/logger/Log";
import bcrypt from "bcryptjs";
import { Strategy } from "passport";
import pino from "pino";

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("bcryptjs");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe("CustomerLocalStrategy", (): void =>
{
    let strategy: CustomerLocalStrategy;
    let mockCustomerService: jest.Mocked<CustomerServiceImpl>;
    const mockCustomer = { customer_id: 1, password: "hashedPassword" };
    const mockDone = jest.fn();
    let verificationFn: any;
    let localStrategy: Strategy;

    const mockRequest = {
        body: {
            email: "test@example.com",
            password: "password123"
        }
    };

    beforeEach((): void =>
    {
        mockCustomerService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer)
        } as unknown as jest.Mocked<CustomerServiceImpl>;

        jest.spyOn(CustomerServiceImpl, "getInstance").mockReturnValue(mockCustomerService);

        strategy = CustomerLocalStrategy.getInstance();

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "password123" }
        });

        (CustomerServiceImpl.prototype.fetchByEmail as jest.Mock).mockResolvedValue({
            customer_id: 1,
            password: "hashedPassword"
        });

        localStrategy = strategy.getStrategy();

        verificationFn = (localStrategy as any)._verify;
    });

    afterEach((): void =>
    {
        jest.resetAllMocks();
        jest.restoreAllMocks();
        (CustomerLocalStrategy as any).instance = null;
    });

    it("should authenticate successfully with correct credentials", async (): Promise<void> =>
    {
        (bcrypt.compare as jest.Mock).mockImplementation((password: any, hash: any, callback: any): void =>
        {
            callback(null, true);
        });

        await verificationFn(mockRequest, "test@example.com", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: 1,
            login_type: "CUSTOMER_LOGIN"
        });

        expect(mockCustomerService.fetchByEmail).toHaveBeenCalled();
    });

    it("should fail authentication if validation fails", async (): Promise<void> =>
    {
        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            error: new Error("Validation failed")
        });

        await verificationFn(mockRequest, "invalid-email", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(expect.any(Error));
    });

    it("should handle errors during login and call logger.error", async (): Promise<void> =>
    {
        const mockError = new Error("Test error");

        jest.spyOn(mockCustomerService, "fetchByEmail").mockRejectedValue(mockError);

        await verificationFn(
            { body: {} },
            "test@example.com",
            "password123",
            mockDone
        );

        await Promise.resolve();

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining("Error during login: Test error")
        );

        expect(mockDone).toHaveBeenCalledWith(mockError);
    });

    it("should handle case where customer is not found by email and return an error", async (): Promise<void> =>
    {
        const mockProfile = {
            id: "google-profile-id",
            email: "test@example.com",
            password: "password123"
        };

        jest.spyOn(mockCustomerService, "fetchByEmail").mockResolvedValue(null);

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, {
            message: "Incorrect email or password"
        });

        expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.email });
    });

    it("should fail authentication if password comparison fails", async (): Promise<void> =>
    {
        (bcrypt.compare as jest.Mock).mockImplementation((password: any, hash: any, callback: any): void =>
        {
            callback(null, false);
        });

        await verificationFn(mockRequest, "test@example.com", "wrongpassword", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, { message: "Incorrect email or password" });
    });

    it("should fail authentication if password comparison fails due to bcrypt error", async (): Promise<void> =>
    {
        (bcrypt.compare as jest.Mock).mockImplementation((password: any, hash: any, callback: any): void =>
        {
            callback(new Error("Bcrypt error"), false);
        });

        await verificationFn(mockRequest, "test@example.com", "wrongpassword", mockDone);

        expect(mockDone).toHaveBeenCalledWith(expect.any(Error));
        expect(mockDone).toHaveBeenCalledWith(new Error("Bcrypt error"));
    });

    describe("constructor", (): void =>
    {
        it("should throw InstantiationError if not using the getInstance method", (): void =>
        {
            expect((): CustomerLocalStrategy => new CustomerLocalStrategy((): void =>
            {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void =>
        {
            expect(CustomerLocalStrategy.getInstance()).toBeInstanceOf(CustomerLocalStrategy);
        });
    });

    describe("getStrategyName", (): void =>
    {
        it("should return strategy name", (): void =>
        {
            expect(strategy.getStrategyName()).toBe("CUSTOMER_LOCAL_STRATEGY");
        });
    });
});
