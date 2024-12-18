import { CompanyMetricsRouter } from "@modules/company-service/routes/metrics/CompanyMetricsRouter";
import {
    CompanyMetricsControllerImpl
} from "@modules/company-service/controllers/metrics/impl/CompanyMetricsControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { CustomRouter } from "@utils/router/CustomRouter";

jest.mock("@modules/company-service/controllers/metrics/impl/CompanyMetricsControllerImpl");

jest.mock("@utils/router/CustomRouter");

jest.mock("@modules/company-service/routes/metrics/io/CompanyMetricsMiddlewares");

describe("CompanyMetricsRouter", (): void =>
{
    let controllerMock: jest.Mocked<CompanyMetricsControllerImpl>;
    let routeMock: jest.Mock;

    beforeEach((): void =>
    {
        CompanyMetricsRouter["instance"] = null;

        routeMock = jest.fn().mockReturnValue({
            get: jest.fn().mockReturnThis(),
            all: jest.fn().mockReturnThis(),
            post: jest.fn().mockReturnThis()
        });
        jest.spyOn(CustomRouter.prototype, "route").mockImplementation(routeMock);

        controllerMock = {} as unknown as jest.Mocked<CompanyMetricsControllerImpl>;

        jest.spyOn(CompanyMetricsControllerImpl, "getInstance").mockReturnValue(controllerMock);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): CompanyMetricsRouter => new CompanyMetricsRouter(controllerMock, Enforce)).toThrow(InstantiationError);
    });

    it("should return the singleton instance of CompanyMetricsRouter", (): void =>
    {
        const instance1: CompanyMetricsRouter = CompanyMetricsRouter.getInstance();
        const instance2: CompanyMetricsRouter = CompanyMetricsRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should set up routes correctly", (): void =>
    {
        CompanyMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/customer/:id");
        expect(routeMock).toHaveBeenCalledWith("/single/:company_id");
        expect(routeMock).toHaveBeenCalledWith("/:id");
    });

    it("should call fetchByIdHandler route with GET method", (): void =>
    {
        CompanyMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/customer/:id");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(
            controllerMock.fetchByIdHandler
        );
    });

    it("should call fetchWithFiltersHandler route with GET method", (): void =>
    {
        CompanyMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/single/:company_id");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(
            controllerMock.fetchWithFiltersHandler
        );
    });

    it("should call fetchCustomerMetricsHandler route with GET method", (): void =>
    {
        CompanyMetricsRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/:id");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(
            controllerMock.fetchCustomerMetricsHandler
        );
    });
});

function Enforce(): void
{
}
