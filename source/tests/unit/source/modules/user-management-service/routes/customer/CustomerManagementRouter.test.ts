import { CustomerRouter } from "@modules/user-service/routes/customer/CustomerRouter";
import { CustomerControllerImpl } from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/customer/impl/CustomerControllerImpl", () =>
{
    return {
        CustomerControllerImpl: {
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

describe("CustomerManagementRouter", (): void =>
{
    let routerInstance: CustomerRouter;
    let mockController: jest.Mocked<CustomerControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = CustomerControllerImpl.getInstance() as jest.Mocked<CustomerControllerImpl>;
    });

    describe("Singleton Behavior", (): void =>
    {
        it("should create a single instance of CustomerManagementRouter", (): void =>
        {
            routerInstance = CustomerRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(CustomerRouter);

            const secondInstance: CustomerRouter = CustomerRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): CustomerRouter => new CustomerRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = CustomerRouter.getInstance();
        });

        it("should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
            expect(routeSpy).toHaveBeenCalledWith("/create");
            expect(routeSpy).toHaveBeenCalledWith("/onboard");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
        });
    });

    describe("Routes", (): void =>
    {
        let routeMock: jest.Mock;
        let allMock: jest.Mock;
        let getMock: jest.Mock;
        let postMock: jest.Mock;
        let putMock: jest.Mock;
        let deleteMock: jest.Mock;

        const setupRouteMocks: () => void = (): void =>
        {
            allMock = jest.fn().mockReturnThis();
            getMock = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();
            putMock = jest.fn().mockReturnThis();
            deleteMock = jest.fn().mockReturnThis();

            routeMock = jest.fn(() => ({
                all: allMock,
                get: getMock,
                post: postMock,
                put: putMock,
                delete: deleteMock
            }));
        };

        beforeEach((): void =>
        {
            setupRouteMocks();

            routerInstance = CustomerRouter.getInstance();
            routerInstance["router"] = { route: routeMock } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should trigger the route with '/' and ensure proper middlewares are set", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/create' and set the correct middlewares", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/create");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should call route with '/onboard' and set the correct middlewares", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/onboard");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should trigger the route with '/:id' and set the correct middlewares", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/:id");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(putMock).toHaveBeenCalled();
            expect(getMock).toHaveBeenCalled();
            expect(deleteMock).toHaveBeenCalled();
        });
    });
});
