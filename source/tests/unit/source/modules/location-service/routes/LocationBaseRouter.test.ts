import { LocationBaseRouter } from "@modules/location-service/routes/LocationBaseRouter";
import { InstantiationError } from "@errors/InstantiationError";
import { LocationRouter } from "@modules/location-service/routes/location/LocationRouter";
import { LocationMetricsRouter } from "@modules/location-service/routes/metrics/LocationMetricsRouter";

jest.mock('express', () => {
    const mockRouterInstance = {
        route: jest.fn(() => ({
            all: jest.fn(),
            get: jest.fn(),
        })),
        get: jest.fn(),
        use: jest.fn(),
    };

    return {
        Router: jest.fn(() => mockRouterInstance),
        __mockRouterInstance: mockRouterInstance,
    };
});

jest.mock("@modules/location-service/routes/location/LocationRouter", () => ({
    LocationRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/location-service/routes/template/TemplateRouter", () => ({
    TemplateRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/location-service/routes/metrics/LocationMetricsRouter", () => ({
    LocationMetricsRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("LocationBaseRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void =>
    {
        expect((): LocationBaseRouter => new LocationBaseRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): LocationBaseRouter => new LocationBaseRouter((): void =>
        {
        })).toThrow(
            "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void =>
    {
        LocationBaseRouter.getInstance();
        const locationRouterInstance: LocationRouter = LocationRouter.getInstance();
        const locationMetricsRouterInstance: LocationMetricsRouter = LocationMetricsRouter.getInstance();

        locationRouterInstance.getRouter();
        locationMetricsRouterInstance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/metrics", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void =>
    {
        const instance1: LocationBaseRouter = LocationBaseRouter.getInstance();
        const instance2: LocationBaseRouter = LocationBaseRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});
