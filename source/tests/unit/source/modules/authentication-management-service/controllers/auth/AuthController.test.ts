import {
    AuthController
} from "@modules/auth-service/controllers/auth/AuthController";

describe("AuthController Interface", (): void =>
{
    let authController: AuthController;

    beforeEach((): void =>
    {
        authController = {
            fetchProfileHandler: jest.fn(),
            afterLoginHandler: jest.fn(),
            refreshJwtTokenHandler: jest.fn(),
            forgotHandler: jest.fn(),
            createHandler: jest.fn()
        };
    });

    it("should define fetchProfileHandler method", (): void =>
    {
        expect(authController.fetchProfileHandler).toBeDefined();
        expect(typeof authController.fetchProfileHandler).toBe("function");

        const mockFn = authController.fetchProfileHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define afterLoginHandler method", (): void =>
    {
        expect(authController.afterLoginHandler).toBeDefined();
        expect(typeof authController.afterLoginHandler).toBe("function");

        const mockFn = authController.afterLoginHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define refreshJwtTokenHandler method", (): void =>
    {
        expect(authController.refreshJwtTokenHandler).toBeDefined();
        expect(typeof authController.refreshJwtTokenHandler).toBe("function");

        const mockFn = authController.refreshJwtTokenHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
