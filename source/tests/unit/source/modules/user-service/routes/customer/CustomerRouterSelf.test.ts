import { CustomerRouterSelf } from "@modules/user-service/routes/customer/CustomerRouterSelf";
import { CustomerControllerImpl } from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/customer/impl/CustomerControllerImpl", () =>
{
    return {
        CustomerControllerImpl: {
            getInstance: jest.fn(() => ({
                selfOnboardHandler: jest.fn(),
                fetchCurrentStateByIdHandler: jest.fn()
            }))
        }
    };
});

describe("CustomerRouterSelf", (): void =>
{
    let routerInstance: CustomerRouterSelf;
    let mockController: jest.Mocked<CustomerControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = CustomerControllerImpl.getInstance() as jest.Mocked<CustomerControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = CustomerRouterSelf.getInstance();
            expect(routerInstance).toBeInstanceOf(CustomerRouterSelf);

            const secondInstance: CustomerRouterSelf = CustomerRouterSelf.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): CustomerRouterSelf => new CustomerRouterSelf(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = CustomerRouterSelf.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/onboard");
            expect(routeSpy).toHaveBeenCalledWith("/:email");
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

            routerInstance = CustomerRouterSelf.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/onboard' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/onboard");

            expect(all).toHaveBeenCalled();
            const [middleware1] = all.mock.calls[0] || [];

            expect(typeof middleware1).toBe("function");

            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/:email' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/:email");

            expect(all).toHaveBeenCalled();
            const [middleware1] = all.mock.calls[0] || [];

            expect(typeof middleware1).toBe("function");

            expect(getMock).toHaveBeenCalled();
        });
    });
});

