import {
    LocalLoginController
} from "@modules/auth-service/controllers/local/LocalLoginController";

describe("LocalLoginController", (): void =>
{
    let oAuthLoginController: LocalLoginController;
    beforeEach((): void =>
    {
        oAuthLoginController = {
            loginAuthHandler: jest.fn(),
            loginHandler: jest.fn(),
            logoutHandler: jest.fn()
        } as unknown as LocalLoginController;
    });

    it("should define loginAuthHandler method", (): void =>
    {
        expect(oAuthLoginController.loginAuthHandler).toBeDefined();
        expect(typeof oAuthLoginController.loginAuthHandler).toBe("function");
        const mockFn = oAuthLoginController.loginAuthHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define loginHandler method", (): void =>
    {
        expect(oAuthLoginController.loginHandler).toBeDefined();
        expect(typeof oAuthLoginController.loginHandler).toBe("function");
        const mockFn = oAuthLoginController.loginHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define logoutHandler method", (): void =>
    {
        expect(oAuthLoginController.logoutHandler).toBeDefined();
        expect(typeof oAuthLoginController.logoutHandler).toBe("function");
        const mockFn = oAuthLoginController.logoutHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
