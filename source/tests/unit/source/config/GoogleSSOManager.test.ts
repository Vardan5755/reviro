// import { GoogleSSOManager } from "../../../../config/auth/sso/GoogleSSOManager";
// import {
//     UserManagementServiceImpl
// } from "../../../../modules/user-management-service/services/UserManagementServiceImpl";
// import passport from "passport";
// import { Profile } from "passport-google-oauth20";
// import Config from "../../../../config/system-config/Config";
// import { IAuthConfig } from "../../../../config/system-config/io/IAuthConfig";
//
// jest.mock("../../../../modules/user-management-service/services/UserManagementServiceImpl");
// jest.mock("../../../../config/system-config/Config");
// jest.mock("passport");
//
// describe("GoogleSSOManager", () =>
// {
//     let googleSSOManager: GoogleSSOManager;
//     let mockUserManagementService: jest.Mocked<UserManagementServiceImpl>;
//     let mockConfig: jest.Mocked<Config>;
//
//     beforeEach(() =>
//     {
//         mockUserManagementService = UserManagementServiceImpl.getInstance() as jest.Mocked<UserManagementServiceImpl>;
//         mockConfig = Config.getInstance() as jest.Mocked<Config>;
//         googleSSOManager = GoogleSSOManager.getInstance();
//     });
//
//     afterEach(() =>
//     {
//         jest.clearAllMocks();
//     });
//
//     it("should return the single instance of GoogleSSOManager", () =>
//     {
//         const instance = GoogleSSOManager.getInstance();
//         expect(instance).toBe(googleSSOManager);
//     });
//
//     it("should throw an error if instantiated directly", () =>
//     {
//         expect(() => new GoogleSSOManager(() =>
//         {
//         })).toThrow("Error: Instantiation failed: Use GoogleSSOManager.getInstance() instead of new.");
//     });
//
//     it("should initialize passport with Google strategy", async () =>
//     {
//         const authConfig: IAuthConfig = {
//             clientId: "test-client-id",
//             clientSecret: "test-client-secret",
//             callbackUrl: "test-callback-url",
//             sessionSecret: "test-session",
//             frontend_url: "test-frontend-url"
//         };
//         mockConfig.authConfig = authConfig;
//
//         await googleSSOManager.connect();
//
//         expect(passport.use).toHaveBeenCalledWith(expect.anything());
//         expect(passport.serializeUser).toHaveBeenCalled();
//         expect(passport.deserializeUser).toHaveBeenCalled();
//     });
//
//     it("should handle errors during Google authentication", async () =>
//     {
//         mockConfig.authConfig = {
//             clientId: "test-client-id",
//             clientSecret: "test-client-secret",
//             callbackUrl: "test-callback-url",
//             sessionSecret: "test-session",
//             frontend_url: "test-frontend-url"
//         };
//
//         const mockProfile: Profile = {
//             id: "test-id",
//             displayName: "Test User",
//             name: { familyName: "User", givenName: "Test" },
//             emails: [{ value: "test@example.com", verified: true }],
//             photos: [{ value: "test-photo-url" }],
//             provider: "google",
//             _json: {
//                 "iss": "https:// accounts. google. com",
//                 "azp": "1234987819200.apps. googleusercontent. com",
//                 "aud": "1234987819200.apps. googleusercontent. com",
//                 "sub": "10769150350006150715113082367",
//                 "at_hash": "HK6E_P6Dh8Y93mRNtsDB1Q",
//                 "hd": "example. com",
//                 "email": "jsmith@example. com",
//                 "email_verified": true,
//                 "iat": 1353601026,
//                 "exp": 1353604926,
//                 "nonce": "0394852-3190485-2490358"
//             },
//             profileUrl: "",
//             _raw: ""
//         };
//
//         mockUserManagementService.fetchByGoogleId().mockRejectedValue(new Error("Test error"));
//
//         const strategyCallback = (passport.use as jest.Mock).mock.calls[0][1];
//         const done = jest.fn();
//
//         await strategyCallback({}, "accessToken", "refreshToken", mockProfile, done);
//
//         expect(done).toHaveBeenCalledWith(expect.any(Error), null);
//     });
// });
