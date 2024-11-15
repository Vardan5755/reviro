import { LoginTypes } from "@common/io/LoginTypes";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { IAuthConfig } from "@config/system-config/io/IAuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import {
    ReviewerManagementService
} from "@modules/user-management-service/services/reviewer/ReviewerManagementService";
import { createLogger } from "@utils/logger/Log";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pino from "pino";
import Config from "../../../system-config/Config";

const logger: pino.Logger = createLogger(module);

/**
 * Strategy for authenticating reviewers using Google authentication.
 */
export class ReviewerGoogleAuthStrategy implements AuthStrategy
{
    /**
     * Reviewer strategy name.
     * @private
     */
    private static readonly REVIEWER_STRATEGY: string = "REVIEWER_STRATEGY";

    /**
     * The singleton instance of `ReviewerAuthStrategy`.
     * @private
     */
    private static instance: ReviewerGoogleAuthStrategy;

    /**
     * The ReviewerManagementService instance.
     * @private
     */
    private service: ReviewerManagementService;

    /**
     * Constructs a new ReviewerAuthStrategy instance.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerAuthStrategy.getInstance() instead of new.");
        }

        this.service = ReviewerManagementServiceImpl.getInstance();
    }

    public static getInstance(): ReviewerGoogleAuthStrategy
    {
        if (!ReviewerGoogleAuthStrategy.instance)
        {
            ReviewerGoogleAuthStrategy.instance = new ReviewerGoogleAuthStrategy(Enforce);
        }

        return ReviewerGoogleAuthStrategy.instance;
    }

    /**
     * Initializes the Google OAuth 2.0 strategy for reviewer authentication.
     * This method configures Passport to use the Google OAuth 2.0 strategy for authentication.
     *
     * @returns {GoogleStrategy} The Google OAuth 2.0 strategy for customer authentication.
     */
    public getStrategy(): GoogleStrategy
    {
        const authConfig: IAuthConfig = Config.getInstance().authConfig;

        return new GoogleStrategy({
            clientID: process.env.GOOGLE_CLIENT_ID || authConfig.clientId,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || authConfig.clientSecret,
            callbackURL: `${process.env.GOOGLE_CALLBACK_URL || authConfig.callbackUrl}?login_type=${LoginTypes.REVIEWER_LOGIN}`
        }, async (accessToken, refreshToken, profile, done) =>
        {
            try
            {
                let reviewer: IReviewer = await this.service.fetchByGoogleId({ google_id: profile.id }, false);

                if (!reviewer)
                {
                    const email: string = profile.emails?.[0].value || "";
                    reviewer = await this.service.fetchByEmail({ email }, false);

                    if (reviewer)
                    {
                        reviewer = await this.service.update({
                            id: reviewer.reviewer_id,
                            google_id: profile.id
                        });
                    }
                    else
                    {
                        reviewer = await this.service.create({
                            google_id: profile.id,
                            email,
                            first_name: profile.name.givenName,
                            last_name: profile.name.familyName,
                            profile_picture: profile.photos?.[0].value
                        });
                    }
                }

                done(null, {
                    id: reviewer.reviewer_id,
                    login_type: LoginTypes.REVIEWER_LOGIN
                });
            }
            catch (error)
            {
                logger.error("Error during Google authentication:", error.message);
                done(error);
            }
        });
    }

    /**
     * Returns the strategy name.
     *
     * @returns The strategy name.
     */
    public getStrategyName(): string
    {
        return ReviewerGoogleAuthStrategy.REVIEWER_STRATEGY;
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
