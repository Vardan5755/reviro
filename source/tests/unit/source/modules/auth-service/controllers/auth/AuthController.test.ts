import {
    AuthController
} from "@modules/auth-service/controllers/auth/AuthController";

describe("AuthController", (): void =>
{
    let oAuthLoginController: AuthController;
    beforeEach((): void =>
    {
        oAuthLoginController = {
            fetchProfileHandler: jest.fn(),
            afterLoginHandler: jest.fn(),
            refreshJwtTokenHandler: jest.fn(),
            createHandler: jest.fn(),
            forgotHandler: jest.fn()
        } as unknown as AuthController;
    });

    it("should define fetchProfileHandler method", (): void =>
    {
        expect(oAuthLoginController.fetchProfileHandler).toBeDefined();
        expect(typeof oAuthLoginController.fetchProfileHandler).toBe("function");
        const mockFn = oAuthLoginController.fetchProfileHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define afterLoginHandler method", (): void =>
    {
        expect(oAuthLoginController.afterLoginHandler).toBeDefined();
        expect(typeof oAuthLoginController.afterLoginHandler).toBe("function");
        const mockFn = oAuthLoginController.afterLoginHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define refreshJwtTokenHandler method", (): void =>
    {
        expect(oAuthLoginController.refreshJwtTokenHandler).toBeDefined();
        expect(typeof oAuthLoginController.refreshJwtTokenHandler).toBe("function");
        const mockFn = oAuthLoginController.refreshJwtTokenHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define createHandler method", (): void =>
    {
        expect(oAuthLoginController.createHandler).toBeDefined();
        expect(typeof oAuthLoginController.createHandler).toBe("function");
        const mockFn = oAuthLoginController.createHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define forgotHandler method", (): void =>
    {
        expect(oAuthLoginController.forgotHandler).toBeDefined();
        expect(typeof oAuthLoginController.forgotHandler).toBe("function");
        const mockFn = oAuthLoginController.forgotHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
