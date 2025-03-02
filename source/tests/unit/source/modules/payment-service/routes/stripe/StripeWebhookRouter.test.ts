import { StripeWebhookRouter } from "@modules/payment-service/routes/stripe/StripeWebhookRouter";
import { StripeWebhookControllerImpl } from "@modules/payment-service/controllers/stripe/impl/StripeWebhookControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

describe("StripeWebhookRouter", (): void =>
{
    let routerInstance: StripeWebhookRouter;
    let mockController: jest.Mocked<StripeWebhookControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = StripeWebhookControllerImpl.getInstance() as jest.Mocked<StripeWebhookControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = StripeWebhookRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(StripeWebhookRouter);

            const secondInstance: StripeWebhookRouter = StripeWebhookRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): StripeWebhookRouter => new StripeWebhookRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = StripeWebhookRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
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

            routerInstance = StripeWebhookRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/onboard' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/");

            expect(all).toHaveBeenCalled();
            const [middleware1] = all.mock.calls[0] || [];

            expect(typeof middleware1).toBe("function");

            expect(postMock).toHaveBeenCalled();
        });
    });
});

