import { LocationRouterSelf } from "@modules/location-service/routes/location/LocationRouterSelf";
import { LocationControllerImpl } from "@modules/location-service/controllers/location/impl/LocationControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/location-service/controllers/location/impl/LocationControllerImpl", () =>
{
    return {
        LocationControllerImpl: {
            getInstance: jest.fn(() => ({
                createSelfHandler: jest.fn()
            }))
        }
    };
});

describe("LocationRouterSelf", (): void =>
{
    let routerInstance: LocationRouterSelf;
    let mockController: jest.Mocked<LocationControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = LocationControllerImpl.getInstance() as jest.Mocked<LocationControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = LocationRouterSelf.getInstance();
            expect(routerInstance).toBeInstanceOf(LocationRouterSelf);

            const secondInstance: LocationRouterSelf = LocationRouterSelf.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): LocationRouterSelf => new LocationRouterSelf(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = LocationRouterSelf.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/create");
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

            routerInstance = LocationRouterSelf.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/onboard' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/create");

            expect(all).toHaveBeenCalled();
            const [middleware1] = all.mock.calls[0] || [];

            expect(typeof middleware1).toBe("function");

            expect(postMock).toHaveBeenCalled();
        });
    });
});

