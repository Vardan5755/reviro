import { ReviewerOauthStrategy } from "@config/auth/oauth/strategies/ReviewerOauthStrategy";
import { ReviewerServiceImpl } from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { Strategy } from "passport";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
jest.mock("@modules/user-service/services/reviewer/impl/ReviewerServiceImpl");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    }),
}));

const logger: pino.Logger = createLogger(module);

describe("ReviewerOauthStrategy", (): void => {
    let strategy: ReviewerOauthStrategy;
    let mockReviewerService: jest.Mocked<ReviewerServiceImpl>;
    const mockReviewer = { reviewer_id: 1, password: "hashedPassword"};
    const mockProfile = {
        id: "googleId",
        emails: [{ value: "test@example.com" }],
        name: { givenName: "John", familyName: "Doe" },
        photos: [{ value: "profilePictureUrl" }],
    };

    beforeEach((): void => {
        mockReviewerService = {
            fetchByEmail: jest.fn().mockResolvedValue(mockReviewer),
            fetchByGoogleId: jest.fn().mockResolvedValue(mockReviewer),
            update: jest.fn().mockResolvedValue(mockReviewer),
            create: jest.fn().mockResolvedValue(mockReviewer),
        } as unknown as jest.Mocked<ReviewerServiceImpl>;

        jest.spyOn(ReviewerServiceImpl, "getInstance").mockReturnValue(mockReviewerService);

        strategy = ReviewerOauthStrategy.getInstance();
    });

    afterEach((): void => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
        (ReviewerOauthStrategy as any).instance = null;
    });

    it("should create a new reviewer if one doesn't exist", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "password123",
            },
            profile: mockProfile,
        };
        (ReviewerServiceImpl.getInstance().fetchByGoogleId as jest.Mock).mockResolvedValueOnce(null);
        (ReviewerServiceImpl.getInstance().fetchByEmail as jest.Mock).mockResolvedValueOnce(null);
        (ReviewerServiceImpl.getInstance().create as jest.Mock).mockResolvedValueOnce(mockReviewer);

        const localStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, mockProfile.id, mockProfile, mockDone);

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: 1,
            login_type: "REVIEWER_LOGIN",
        });

        expect(ReviewerServiceImpl.getInstance().fetchByEmail ).toHaveBeenCalledWith({ email: "test@example.com" }, false);

        expect(ReviewerServiceImpl.getInstance().create).toHaveBeenCalledWith({
            google_id: mockProfile.id,
            email: mockProfile.emails[0].value,
            first_name: mockProfile.name.givenName,
            last_name: mockProfile.name.familyName,
            profile_picture: mockProfile.photos[0].value,
        });
    });

    it("should update reviewer if one exists", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockRequest = {
            body: {
                email: "test@example.com",
                password: "password123",
            },
            profile: mockProfile,
        };

        (ReviewerServiceImpl.getInstance().fetchByGoogleId as jest.Mock).mockResolvedValueOnce(null);
        (ReviewerServiceImpl.getInstance().fetchByEmail as jest.Mock).mockResolvedValueOnce(mockReviewer);

        (ReviewerServiceImpl.getInstance().update as jest.Mock).mockResolvedValueOnce(mockReviewer);

        const localStrategy: Strategy = strategy.getStrategy();
        const verificationFn: any = (localStrategy as any)._verify;

        await verificationFn(mockRequest, mockProfile.id, mockProfile, mockDone);

        expect(ReviewerServiceImpl.getInstance().update).toHaveBeenCalledWith({
            id: mockReviewer.reviewer_id,
            google_id: mockProfile.id,
        });

        expect(mockDone).toHaveBeenCalledWith(null, {
            id: 1,
            login_type: "REVIEWER_LOGIN",
        });
    });

    it("should handle errors during Google authentication and call logger.error", async (): Promise<void> => {
        const mockDone = jest.fn();
        const mockError = new Error("Test error");

        jest.spyOn(mockReviewerService, "fetchByGoogleId").mockRejectedValue(mockError);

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
            expect((): ReviewerOauthStrategy => new ReviewerOauthStrategy((): void => {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void => {
            expect(ReviewerOauthStrategy.getInstance()).toBeInstanceOf(ReviewerOauthStrategy);
        });
    });

    describe("getStrategyName", (): void => {
        it("should return strategy name", (): void => {
            expect(strategy.getStrategyName()).toBe("REVIEWER_STRATEGY");
        });
    });
});
