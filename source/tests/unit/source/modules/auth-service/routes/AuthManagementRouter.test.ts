import { InstantiationError } from "@errors/InstantiationError";
import { AuthBaseRouter } from "@modules/auth-service/routes/AuthBaseRouter";

jest.mock("express", (): any =>
{
    const originalModule: any = jest.requireActual("express");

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

jest.mock("@modules/auth-service/routes/auth/AuthRouter", () => ({
    AuthRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/auth-service/routes/local/LocalLoginRouter", () => ({
    LocalLoginRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/auth-service/routes/oauth/OAuthLoginRouter", () => ({
    OAuthLoginRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("AuthBaseRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an error when instantiated directly without using getInstance", (): void =>
    {
        expect((): AuthBaseRouter => new AuthBaseRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): AuthBaseRouter => new AuthBaseRouter((): void =>
        {
        })).toThrow("Error: Instantiation failed: Use AuthBaseRouter.getInstance() instead of new.");
    });

    it("should initialize routes correctly", (): void =>
    {
        const instance: AuthBaseRouter = AuthBaseRouter.getInstance();

        instance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/local", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/oauth", expect.any(Object));
    });

    it("should return the singleton instance when getInstance is called", (): void =>
    {
        const instance1: AuthBaseRouter = AuthBaseRouter.getInstance();
        const instance2: AuthBaseRouter = AuthBaseRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1).toBeInstanceOf(AuthBaseRouter);
    });

    it("should call the enforce function correctly in the constructor", (): void =>
    {
        const enforceSpy = jest.fn();
        expect((): AuthBaseRouter => new AuthBaseRouter(enforceSpy)).toThrow(InstantiationError);
        expect(enforceSpy).not.toHaveBeenCalled();
    });
});
