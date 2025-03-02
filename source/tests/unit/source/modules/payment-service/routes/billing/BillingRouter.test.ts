import { BillingRouter } from "@modules/payment-service/routes/billing/BillingRouter";
import { BillingControllerImpl } from "@modules/payment-service/controllers/billing/impl/BillingControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/payment-service/controllers/billing/impl/BillingControllerImpl", () =>
{
    return {
        BillingControllerImpl: {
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

describe("BillingRouter", (): void =>
{
    let routerInstance: BillingRouter;
    let mockController: jest.Mocked<BillingControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = BillingControllerImpl.getInstance() as jest.Mocked<BillingControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = BillingRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(BillingRouter);

            const secondInstance: BillingRouter = BillingRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): BillingRouter => new BillingRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = BillingRouter.getInstance();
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

            routerInstance = BillingRouter.getInstance();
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

