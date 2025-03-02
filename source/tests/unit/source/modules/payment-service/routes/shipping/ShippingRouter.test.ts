import { ShippingRouter } from "@modules/payment-service/routes/shipping/ShippingRouter";
import { ShippingControllerImpl } from "@modules/payment-service/controllers/shipping/impl/ShippingControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/payment-service/controllers/shipping/impl/ShippingControllerImpl", () =>
{
    return {
        ShippingControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn(),
                fetchByLocationIdHandler: jest.fn(),
            }))
        }
    };
});

describe("ShippingRouter", (): void =>
{
    let routerInstance: ShippingRouter;
    let mockController: jest.Mocked<ShippingControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = ShippingControllerImpl.getInstance() as jest.Mocked<ShippingControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = ShippingRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(ShippingRouter);

            const secondInstance: ShippingRouter = ShippingRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): ShippingRouter => new ShippingRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = ShippingRouter.getInstance();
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

            routerInstance = ShippingRouter.getInstance();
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

