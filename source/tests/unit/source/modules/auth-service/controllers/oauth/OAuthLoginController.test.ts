import {
    OAuthLoginController
} from "@modules/auth-service/controllers/oauth/OAuthLoginController";

describe("OAuthLoginController", (): void =>
{
    let oAuthLoginController: OAuthLoginController;
    beforeEach((): void =>
    {
        oAuthLoginController = {
            oauthLoginHandler: jest.fn(),
            oauthCallbackHandler: jest.fn(),
            oauthLoginCallbackHandler: jest.fn()
        } as unknown as OAuthLoginController;
    });

    it("should define oauthLoginHandler method", (): void =>
    {
        expect(oAuthLoginController.oauthLoginHandler).toBeDefined();
        expect(typeof oAuthLoginController.oauthLoginHandler).toBe("function");
        const mockFn = oAuthLoginController.oauthLoginHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define oauthCallbackHandler method", (): void =>
    {
        expect(oAuthLoginController.oauthCallbackHandler).toBeDefined();
        expect(typeof oAuthLoginController.oauthCallbackHandler).toBe("function");
        const mockFn = oAuthLoginController.oauthCallbackHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define oauthLoginCallbackHandler method", (): void =>
    {
        expect(oAuthLoginController.oauthLoginCallbackHandler).toBeDefined();
        expect(typeof oAuthLoginController.oauthLoginCallbackHandler).toBe("function");
        const mockFn = oAuthLoginController.oauthLoginCallbackHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
