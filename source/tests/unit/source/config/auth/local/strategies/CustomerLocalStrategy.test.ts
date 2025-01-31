import { CustomerLocalStrategy } from "@config/auth/local/strategies/CustomerLocalStrategy";
import { LoginDataValidator } from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import bcrypt from "bcrypt";
import {InstantiationError} from "@errors/InstantiationError";
import {Strategy} from "passport";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("bcrypt");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

const logger: pino.Logger = createLogger(module);

describe("CustomerLocalStrategy", ():void => {
    let strategy: CustomerLocalStrategy;
    let mockCustomerService: jest.Mocked<CustomerServiceImpl>;
    let mockCustomer = { customer_id: 1, password: "hashedPassword" };

    beforeEach(():void => {
        mockCustomerService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer),
        } as unknown as jest.Mocked<CustomerServiceImpl>;

        jest.spyOn(CustomerServiceImpl, 'getInstance').mockReturnValue(mockCustomerService);

        strategy = CustomerLocalStrategy.getInstance();
    });


    afterEach(():void => {
        jest.resetAllMocks();
        jest.restoreAllMocks();
        (CustomerLocalStrategy as any).instance = null;
    });

    it("should authenticate successfully with correct credentials", async ():Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "password123",
            },
        };

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "password123" },
        });

        (bcrypt.compare as jest.Mock).mockImplementation((password:any, hash:any, callback:any):void => {
            callback(null, true);
        });

        const localStrategy:Strategy = strategy.getStrategy();
        const verificationFn:any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, "test@example.com", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: 1,
            login_type: "CUSTOMER_LOGIN",
        });

        expect(mockCustomerService.fetchByEmail).toHaveBeenCalled();
    });

    it("should fail authentication if validation fails", async ():Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "invalid-email",
                password: "password123",
            },
        };

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            error: new Error("Validation failed"),
        });

        const localStrategy:Strategy = strategy.getStrategy();
        const verificationFn:any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, "invalid-email", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(expect.any(Error));
    });

    it("should handle errors during login and call logger.error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockError = new Error("Test error");

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "password123" },
        });

        jest.spyOn(mockCustomerService, "fetchByEmail").mockRejectedValue(mockError);
        const loggerErrorSpy = jest.spyOn(logger, "error").mockImplementation(():void => {});

        const customerLocalStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (customerLocalStrategy as any)._verify;

        await verificationFn(
            { body: {} },
            "test@example.com",
            "password123",
            mockDone
        );

        await Promise.resolve();

        expect(loggerErrorSpy).toHaveBeenCalledWith(
            expect.stringContaining("Error during login: Test error")
        );

        expect(mockDone).toHaveBeenCalledWith(mockError);

        loggerErrorSpy.mockRestore();
    });

    it("should handle case where customer is not found by email and return an error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockProfile = {
            id: "google-profile-id",
            email: "test@example.com",
            password: "password123",
        };

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "password123" },
        });

        jest.spyOn(mockCustomerService, "fetchByEmail").mockResolvedValue(null);

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, {
            message: "Incorrect email or password",
        });

        expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.email });
    });

    it("should fail authentication if password comparison fails", async ():Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "wrongpassword",
            },
        };

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "wrongpassword" },
        });

        (CustomerServiceImpl.prototype.fetchByEmail as jest.Mock).mockResolvedValue({
            customer_id: 1,
            password: "hashedPassword",
        });

        (bcrypt.compare as jest.Mock).mockImplementation((password:any, hash:any, callback:any):void => {
            callback(null, false);
        });

        const localStrategy:Strategy = strategy.getStrategy();
        const verificationFn:any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, "test@example.com", "wrongpassword", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, { message: "Incorrect email or password" });
    });

    it("should fail authentication if password comparison fails due to bcrypt error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "wrongpassword",
            },
        };

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "wrongpassword" },
        });

        (CustomerServiceImpl.prototype.fetchByEmail as jest.Mock).mockResolvedValue({
            customer_id: 1,
            password: "hashedPassword",
        });

        // Simulate an error in bcrypt.compare
        (bcrypt.compare as jest.Mock).mockImplementation((password: any, hash: any, callback: any): void => {
            callback(new Error("Bcrypt error"), false);
        });

        const localStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, "test@example.com", "wrongpassword", mockDone);

        // Assert that the error was passed to the done function
        expect(mockDone).toHaveBeenCalledWith(expect.any(Error));
        expect(mockDone).toHaveBeenCalledWith(new Error("Bcrypt error"));
    });

    describe("constructor", (): void => {
        it("should throw InstantiationError if not using the getInstance method", (): void => {
            expect((): CustomerLocalStrategy => new CustomerLocalStrategy((): void => {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void => {
            expect(CustomerLocalStrategy.getInstance()).toBeInstanceOf(CustomerLocalStrategy);
        });
    });

    describe("getStrategyName", (): void => {
        it("should return strategy name", (): void => {
            expect(strategy.getStrategyName()).toBe("CUSTOMER_LOCAL_STRATEGY");
        });
    });
});
