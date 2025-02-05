import { UserOauthStrategy } from "@config/auth/oauth/strategies/UserOauthStrategy";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { Strategy } from "passport";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
jest.mock("@modules/user-service/services/user/impl/UserServiceImpl");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    }),
}));

const logger: pino.Logger = createLogger(module);

describe("UserOauthStrategy", (): void => {
    let strategy: UserOauthStrategy;
    let mockUserService: jest.Mocked<UserServiceImpl>;
    const mockCustomer = { user_id: 1, password: "hashedPassword" };

    beforeEach((): void => {
        mockUserService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer),
            fetchByGoogleId: jest.fn().mockResolvedValue(mockCustomer),
            update: jest.fn().mockResolvedValue(mockCustomer),
        } as unknown as jest.Mocked<UserServiceImpl>;

        jest.spyOn(UserServiceImpl, "getInstance").mockReturnValue(mockUserService);

        strategy = UserOauthStrategy.getInstance();
    });

        afterEach((): void => {
            jest.resetAllMocks();
            jest.restoreAllMocks();
            (UserOauthStrategy as any).instance = null;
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
            login_type: "USER_LOGIN",
        });

        expect(mockUserService.fetchByGoogleId).toHaveBeenCalled();
    });

    it("should handle case where user is found by email and update Google ID", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockProfile = {
            id: "google-profile-id",
            emails: [{ value: "test@example.com" }],
            photos: [{ value: "profile-picture-url" }],
        };

        jest.spyOn(mockUserService, "fetchByGoogleId").mockResolvedValue(null);

        const mockUser = {
            user_id: "1",
            google_id: "old-google-id",
            email: "test@example.com",
            first_name: "test",
            last_name: "test",
            gender:"male",
            created_at:Date.now(),
            updated_at:Date.now(),
        };
        jest.spyOn(mockUserService, "fetchByEmail").mockResolvedValue(mockUser);

        const updatedUser = { ...mockUser, google_id: "google-profile-id", profile_picture: "profile-picture-url" };
        jest.spyOn(mockUserService, "update").mockResolvedValue(updatedUser);

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: updatedUser.user_id,
            login_type: "USER_LOGIN"
        });

        expect(mockUserService.fetchByGoogleId).toHaveBeenCalledWith({ google_id: mockProfile.id }, false);
        expect(mockUserService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.emails[0].value });
        expect(mockUserService.update).toHaveBeenCalledWith({
            id: mockUser.user_id,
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

        jest.spyOn(mockUserService, "fetchByGoogleId").mockResolvedValue(null);

        jest.spyOn(mockUserService, "fetchByEmail").mockResolvedValue(null);

        const googleStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (googleStrategy as any)._verify;

        await verificationFn("accessToken", "refreshToken", mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, false, {
            message: `User account with email ${mockProfile.emails[0].value} not found. Please contact your administrator.`
        });

        expect(mockUserService.fetchByGoogleId).toHaveBeenCalledWith({ google_id: mockProfile.id }, false);
        expect(mockUserService.fetchByEmail).toHaveBeenCalledWith({ email: mockProfile.emails[0].value });
    });

    it("should handle errors during Google authentication and call logger.error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockError = new Error("Test error");

        jest.spyOn(mockUserService, "fetchByGoogleId").mockRejectedValue(mockError);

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
            expect.stringContaining("Error during Google authentication: Test error")
        );

        expect(mockDone).toHaveBeenCalledWith(mockError);
    });

    describe("constructor", (): void => {
        it("should throw InstantiationError if not using the getInstance method", (): void => {
            expect((): UserOauthStrategy => new UserOauthStrategy((): void => {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void => {
            expect(UserOauthStrategy.getInstance()).toBeInstanceOf(UserOauthStrategy);
        });
    });

    describe("getStrategyName", (): void => {
        it("should return strategy name", (): void => {
            expect(strategy.getStrategyName()).toBe("USER_STRATEGY");
        });
    });
});
