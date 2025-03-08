import { UserLocalStrategy } from "@config/auth/local/strategies/UserLocalStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import { LoginDataValidator } from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { createLogger } from "@utils/logger/Log";
import bcrypt from "bcryptjs";
import { Strategy } from "passport";
import pino from "pino";

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/user-service/services/user/impl/UserServiceImpl");
jest.mock("bcryptjs");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe("UserLocalStrategy", (): void =>
{
    let strategy: UserLocalStrategy;
    let mockUserService: jest.Mocked<UserServiceImpl>;
    const mockUser = { user_id: 1, password: "hashedPassword", is_active: true };
    const mockDone = jest.fn();
    let verificationFn: any;
    let localStrategy: Strategy;
    const mockRequest = {
        body: {
            email: "test@example.com",
            password: "password123",
            is_active: true
        }
    };

    beforeEach((): void =>
    {
        mockUserService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockUser)
        } as unknown as jest.Mocked<UserServiceImpl>;

        jest.spyOn(UserServiceImpl, "getInstance").mockReturnValue(mockUserService);

        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            value: { email: "test@example.com", password: "password123" }
        });

        (UserServiceImpl.prototype.fetchByEmail as jest.Mock).mockResolvedValue({
            user_id: 1,
            password: "hashedPassword"
        });

        strategy = UserLocalStrategy.getInstance();

        localStrategy = strategy.getStrategy();

        verificationFn = (localStrategy as any)._verify;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
        (UserLocalStrategy as any).instance = null;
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
            login_type: "USER_LOGIN"
        });

        expect(mockUserService.fetchByEmail).toHaveBeenCalled();
    });

    it("should fail authentication if validation fails", async (): Promise<void> =>
    {
        (LoginDataValidator.validateBasicLoginRequestBody as jest.Mock).mockReturnValue({
            error: new Error("Validation failed")
        });

        await verificationFn(mockRequest, "invalid-email", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(expect.any(Error));
    });

    it("should fail authentication if user is inactive", async (): Promise<void> =>
    {
        mockUserService.fetchByEmail.mockResolvedValue({
            user_id: "1",
            password: "hashedPassword",
            is_active: false
        } as any);

        await verificationFn(mockRequest, "test@example.com", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, { message: "Can not login: User is inactive" });
        expect(mockUserService.fetchByEmail).toHaveBeenCalledWith({ email: "test@example.com" });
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

    it("should fail authentication if no user is found for the given email", async (): Promise<void> =>
    {
        mockUserService.fetchByEmail.mockResolvedValue(null);

        await verificationFn(mockRequest, "test@example.com", "password123", mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, { message: "Incorrect email or password" });
        expect(mockUserService.fetchByEmail).toHaveBeenCalledWith({ email: "test@example.com" });
    });

    it("should handle errors during login and call logger.error", async (): Promise<void> =>
    {
        const mockError = new Error("Test error");

        jest.spyOn(mockUserService, "fetchByEmail").mockRejectedValue(mockError);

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
            expect((): UserLocalStrategy => new UserLocalStrategy((): void =>
            {
            })).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void =>
        {
            expect(UserLocalStrategy.getInstance()).toBeInstanceOf(UserLocalStrategy);
        });
    });

    describe("getStrategyName", (): void =>
    {
        it("should return strategy name", (): void =>
        {
            expect(strategy.getStrategyName()).toBe("USER_LOCAL_STRATEGY");
        });
    });
});
