import { ContractWebhookRouter } from "@modules/user-service/routes/contract/ContractWebhookRouter";
import { ContractWebhookControllerImpl } from "@modules/user-service/controllers/contract/impl/ContractWebhookControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/contract/impl/ContractWebhookControllerImpl", () =>
{
    return {
        ContractWebhookControllerImpl: {
            getInstance: jest.fn(() => ({
                handleWebhook: jest.fn()
            }))
        }
    };
});

describe("ContractWebhookRouter", (): void =>
{
    let routerInstance: ContractWebhookRouter;
    let mockController: jest.Mocked<ContractWebhookControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = ContractWebhookControllerImpl.getInstance() as jest.Mocked<ContractWebhookControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = ContractWebhookRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(ContractWebhookRouter);

            const secondInstance: ContractWebhookRouter = ContractWebhookRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): ContractWebhookRouter => new ContractWebhookRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = ContractWebhookRouter.getInstance();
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

            routerInstance = ContractWebhookRouter.getInstance();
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

