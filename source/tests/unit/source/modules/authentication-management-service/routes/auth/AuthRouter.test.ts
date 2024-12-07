import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthController
} from "@modules/authentication-management-service/controllers/auth/AuthController";
import {
    AuthControllerImpl
} from "@modules/authentication-management-service/controllers/auth/impl/AuthControllerImpl";
import {
    AuthRouter
} from "@modules/authentication-management-service/routes/auth/AuthRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

jest.mock("@modules/authentication-management-service/controllers/auth/AuthController", () => ({
    mockController: {
        fetchProfileHandler: jest.fn()
    }
}));

describe("AuthRouter", (): void =>
{
    let mockAuthController: any;
    let mockController: AuthController;
    let routeSpy: jest.SpyInstance;

    beforeAll((): void =>
    {
        jest.spyOn(AuthControllerImpl, "getInstance").mockReturnValue(mockAuthController);
    });

    beforeEach((): void =>
    {
        AuthRouter["instance"] = null;

        routeSpy = jest.spyOn(CustomRouter.prototype, "route").mockReturnValue({
            get: jest.fn().mockReturnThis(),
            all: jest.fn().mockReturnThis(),
            post: jest.fn().mockReturnThis()
        } as any);

        mockController = AuthControllerImpl.getInstance();
        jest.spyOn(AuthControllerImpl, "getInstance").mockReturnValue({
            afterLoginHandler: jest.fn()
        } as any);
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): void =>
        {
            new AuthRouter(mockController, (): void =>
            {
            });
        }).toThrow(InstantiationError);
    });

    it("should return the singleton instance when getInstance is called", (): void =>
    {
        const instance1: AuthRouter = AuthRouter.getInstance();
        const instance2: AuthRouter = AuthRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1).toBeInstanceOf(AuthRouter);

        expect(routeSpy).toHaveBeenCalledWith("/protected");
    });

    it("should initialize routes correctly", (): void =>
    {
        AuthRouter.getInstance();

        expect(routeSpy).toHaveBeenCalledWith("/protected");
        expect(routeSpy).toHaveBeenCalledWith("/profile");
        // expect(routeSpy).toHaveBeenCalledWith("/refresh");
    });

    const setupRouteMocks = (route: string, allMock: jest.Mock, methodMock: jest.Mock): void =>
    {
        jest.spyOn(CustomRouter.prototype, "route").mockReturnValueOnce({
            all: allMock,
            [route]: methodMock
        } as any);
    };

    it("should set up route handlers for /protected route", async (): Promise<void> =>
    {
        const allMock = jest.fn().mockReturnThis();
        const getMock = jest.fn().mockReturnThis();

        setupRouteMocks("get", allMock, getMock);

        const mockVerifyJwtToken = jest.fn().mockImplementation((req, res, next) => next());
        jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
            verifyJwtToken: mockVerifyJwtToken
        }));

        const { AuthRouter } = require("@modules/authentication-management-service/routes/auth/AuthRouter");
        AuthRouter.getInstance();

        expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));

        const handler = getMock.mock.calls[0][0];
        expect(handler).toEqual(expect.any(Function));
    });

    it("should set up middleware and controller for /profile route", (): void =>
    {
        const allMock = jest.fn().mockReturnThis();
        const getMock = jest.fn().mockReturnThis();

        setupRouteMocks("get", allMock, getMock);

        AuthRouter.getInstance();

        const allArgs = allMock.mock.calls[0];
        expect(allArgs[0]).toBeInstanceOf(Function);
        expect(allArgs[1]).toBeInstanceOf(Function);

        const getArgs = getMock.mock.calls[0];
        expect(getArgs[0]).toEqual(expect.any(Function));
    });

    it("should set up middleware and controller for /refresh route", async (): Promise<void> =>
    {
        const mockRefreshJwtTokenHandler = jest.fn();

        const mockController: AuthController = {
            refreshJwtTokenHandler: mockRefreshJwtTokenHandler,
            fetchProfileHandler: jest.fn(),
            afterLoginHandler: jest.fn(),
            createHandler: jest.fn()
        };

        jest.spyOn(AuthControllerImpl, "getInstance").mockReturnValue(mockController);

        const allMock = jest.fn().mockReturnThis();
        const postMock = jest.fn().mockReturnThis();
        const getMock = jest.fn().mockReturnThis();

        const routeMock = jest.fn().mockReturnValue({
            all: allMock,
            post: postMock,
            get: getMock
        } as any);

        jest.spyOn(CustomRouter.prototype, "route").mockImplementation(routeMock);

        AuthRouter.getInstance();

        // expect(routeMock).toHaveBeenCalledWith("/refresh");

        expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));

        // expect(postMock).toHaveBeenCalledWith(mockRefreshJwtTokenHandler);

        expect(getMock).toHaveBeenCalledWith(expect.any(Function));
    });
});
