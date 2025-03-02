import { StripeSelfRouter } from "@modules/payment-service/routes/stripe/StripeSelfRouter";
import { StripeControllerSelfImpl } from "@modules/payment-service/controllers/stripe/impl/StripeControllerSelfImpl";
import { InstantiationError } from "@errors/InstantiationError";

describe("StripeSelfRouter", (): void =>
{
    let routerInstance: StripeSelfRouter;
    let mockController: jest.Mocked<StripeControllerSelfImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = StripeControllerSelfImpl.getInstance() as jest.Mocked<StripeControllerSelfImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = StripeSelfRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(StripeSelfRouter);

            const secondInstance: StripeSelfRouter = StripeSelfRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): StripeSelfRouter => new StripeSelfRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = StripeSelfRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/checkout-session");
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

            routerInstance = StripeSelfRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/onboard' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/checkout-session");

            expect(all).toHaveBeenCalled();
            const [middleware1] = all.mock.calls[0] || [];

            expect(typeof middleware1).toBe("function");

            expect(postMock).toHaveBeenCalled();
        });
    });
});

