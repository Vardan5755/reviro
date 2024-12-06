import { AuthManagementRouter } from "@modules/authentication-management-service/routes/AuthManagementRouter";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("express", () =>
{
    const originalModule = jest.requireActual("express");

    const mockRouter = {
        use: jest.fn()
    };

    const Router = jest.fn(() => mockRouter);

    return {
        ...originalModule,
        Router,
        __mockRouterInstance: mockRouter
    };
});

jest.mock("@modules/authentication-management-service/routes/auth/AuthRouter", () => ({
    AuthRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn(() => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/authentication-management-service/routes/local/LocalLoginRouter", () => ({
    LocalLoginRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn(() => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/authentication-management-service/routes/oauth/OAuthLoginRouter", () => ({
    OAuthLoginRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn(() => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("AuthManagementRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an error when instantiated directly without using getInstance", (): void =>
    {
        expect((): AuthManagementRouter => new AuthManagementRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): AuthManagementRouter => new AuthManagementRouter((): void =>
        {
        })).toThrow("Error: Instantiation failed: Use AuthManagementRouter.getInstance() instead of new.");
    });

    it("should initialize routes correctly", (): void =>
    {
        const instance: AuthManagementRouter = AuthManagementRouter.getInstance();

        instance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/local", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/oauth", expect.any(Object));
    });

    it("should return the singleton instance when getInstance is called", (): void =>
    {
        const instance1: AuthManagementRouter = AuthManagementRouter.getInstance();
        const instance2: AuthManagementRouter = AuthManagementRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1).toBeInstanceOf(AuthManagementRouter);
    });

    it("should call the enforce function correctly in the constructor", (): void =>
    {
        const enforceSpy = jest.fn();
        expect((): AuthManagementRouter => new AuthManagementRouter(enforceSpy)).toThrow(InstantiationError);
        expect(enforceSpy).not.toHaveBeenCalled();
    });
});
