import { UserRouter } from "@modules/user-service/routes/user/UserRouter";
import { UserControllerImpl } from "@modules/user-service/controllers/user/impl/UserControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/user/impl/UserControllerImpl", () =>
{
    return {
        UserControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                onboardHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn()
            }))
        }
    };
});

describe("UserManagementRouter", (): void =>
{
    let routerInstance: UserRouter;
    let mockController: jest.Mocked<UserControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = UserControllerImpl.getInstance() as jest.Mocked<UserControllerImpl>;
    });

    describe("Singleton Behavior", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = UserRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(UserRouter);

            const secondInstance: UserRouter = UserRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): UserRouter => new UserRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = UserRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
            expect(routeSpy).toHaveBeenCalledWith("/create");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
        });
    });

    describe("Routes", (): void =>
    {
        let route: jest.Mock;
        let all: jest.Mock;
        let getMock: jest.Mock;
        let postMock: jest.Mock;
        let putMock: jest.Mock;
        let deleteMock: jest.Mock;

        beforeEach((): void =>
        {
            route = jest.fn(() => ({
                all: all,
                get: getMock,
                post: postMock,
                put: putMock,
                delete: deleteMock
            }));

            all = jest.fn().mockReturnThis();
            getMock = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();
            putMock = jest.fn().mockReturnThis();
            deleteMock = jest.fn().mockReturnThis();

            routerInstance = UserRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/create' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/create");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should call route with '/:id' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/:id");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
            expect(putMock).toHaveBeenCalled();
            expect(deleteMock).toHaveBeenCalled();
        });
    });
});
