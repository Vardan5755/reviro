import { OutscraperWebhookRouter } from "@modules/review-service/routes/OutscraperWebhookRouter";
import { OutscraperWebhookControllerImpl } from "@modules/review-service/controllers/impl/OutscraperWebhookControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/review-service/controllers/impl/OutscraperWebhookControllerImpl", () =>
{
    return {
        OutscraperWebhookControllerImpl: {
            getInstance: jest.fn(() => ({
                handleWebhook: jest.fn()
            }))
        }
    };
});

describe("OutscraperWebhookRouter", (): void =>
{
    let routerInstance: OutscraperWebhookRouter;
    let mockController: jest.Mocked<OutscraperWebhookControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = OutscraperWebhookControllerImpl.getInstance() as jest.Mocked<OutscraperWebhookControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = OutscraperWebhookRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(OutscraperWebhookRouter);

            const secondInstance: OutscraperWebhookRouter = OutscraperWebhookRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): OutscraperWebhookRouter => new OutscraperWebhookRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = OutscraperWebhookRouter.getInstance();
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

            routerInstance = OutscraperWebhookRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/");
            expect(all).toHaveBeenCalled();
            expect(postMock).toHaveBeenCalled();
        });
    });
});

