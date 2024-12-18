import { LocationMetricsRouter } from "@modules/location-service/routes/metrics/LocationMetricsRouter";
import {
    LocationMetricsControllerImpl
} from "@modules/location-service/controllers/metrics/impl/LocationMetricsControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { CustomRouter } from "@utils/router/CustomRouter";

jest.mock("@modules/location-service/controllers/metrics/impl/LocationMetricsControllerImpl");

jest.mock("@utils/router/CustomRouter");

jest.mock("@modules/location-service/routes/metrics/io/LocationMetricsMiddlewares");

describe("LocationMetricsRouter", (): void =>
{
    let controllerMock: jest.Mocked<LocationMetricsControllerImpl>;
    let routeMock: jest.Mock;

    beforeEach((): void =>
    {
        LocationMetricsRouter["instance"] = null;

        routeMock = jest.fn().mockReturnValue({
            get: jest.fn().mockReturnThis(),
            all: jest.fn().mockReturnThis(),
            post: jest.fn().mockReturnThis()
        });
        jest.spyOn(CustomRouter.prototype, "route").mockImplementation(routeMock);

        controllerMock = {} as unknown as jest.Mocked<LocationMetricsControllerImpl>;

        jest.spyOn(LocationMetricsControllerImpl, "getInstance").mockReturnValue(controllerMock);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): LocationMetricsRouter => new LocationMetricsRouter(controllerMock, Enforce)).toThrow(InstantiationError);
    });

    it("should return the singleton instance of LocationMetricsRouter", (): void =>
    {
        const instance1: LocationMetricsRouter = LocationMetricsRouter.getInstance();
        const instance2: LocationMetricsRouter = LocationMetricsRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should set up routes correctly", (): void =>
    {
        LocationMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/single/:location_id");
        expect(routeMock).toHaveBeenCalledWith("/:id");
    });

    it("should call fetchByIdHandler route with GET method", (): void =>
    {
        LocationMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/single/:location_id");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(
            controllerMock.fetchByIdHandler
        );
    });

    it("should call fetchWithFiltersHandler route with GET method", (): void =>
    {
        LocationMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/:id");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(
            controllerMock.fetchWithFiltersHandler
        );
    });
});

function Enforce(): void
{
}
