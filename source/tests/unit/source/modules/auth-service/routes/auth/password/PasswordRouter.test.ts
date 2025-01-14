import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthController
} from "@modules/auth-service/controllers/auth/AuthController";
import {
    AuthControllerImpl
} from "@modules/auth-service/controllers/auth/impl/AuthControllerImpl";
import { PasswordRouter } from "@modules/auth-service/routes/auth/password/PasswordRouter";
import { CustomRouter } from "@utils/router/CustomRouter";


describe("PasswordRouter", (): void =>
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
        PasswordRouter["instance"] = null;

        routeSpy = jest.spyOn(CustomRouter.prototype, "route").mockReturnValue({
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
            new PasswordRouter(mockController, (): void =>
            {
            });
        }).toThrow(InstantiationError);
    });

    it("should return the singleton instance when getInstance is called", (): void =>
    {
        const instance1: PasswordRouter = PasswordRouter.getInstance();
        const instance2: PasswordRouter = PasswordRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1).toBeInstanceOf(PasswordRouter);

        expect(routeSpy).toHaveBeenCalledWith("/create");
    });

    it("should initialize routes correctly", (): void =>
    {
        PasswordRouter.getInstance();

        expect(routeSpy).toHaveBeenCalledWith("/create");
        expect(routeSpy).toHaveBeenCalledWith("/forgot");
    });

    const setupRouteMocks = (route: string, allMock: jest.Mock, methodMock: jest.Mock): void =>
    {
        jest.spyOn(CustomRouter.prototype, "route").mockReturnValueOnce({
            all: allMock,
            [route]: methodMock
        } as any);
    };

    it("should set up middleware and controller for /create route", (): void =>
    {
        const allMock = jest.fn().mockReturnThis();
        const postMock = jest.fn().mockReturnThis();

        setupRouteMocks("post", allMock, postMock);

        PasswordRouter.getInstance();

        const allArgs:any = allMock.mock.calls[0];
        expect(allArgs[0]).toBeInstanceOf(Function);
        expect(allArgs[1]).toBeInstanceOf(Function);
    });

    it("should set up middleware and controller for /forgot route", (): void =>
    {
        const allMock = jest.fn().mockReturnThis();
        const postMock = jest.fn().mockReturnThis();

        setupRouteMocks("post", allMock, postMock);

        PasswordRouter.getInstance();

        const allArgs:any = allMock.mock.calls[0];
        expect(allArgs[0]).toBeInstanceOf(Function);
        expect(allArgs[1]).toBeInstanceOf(Function);
    });


});
