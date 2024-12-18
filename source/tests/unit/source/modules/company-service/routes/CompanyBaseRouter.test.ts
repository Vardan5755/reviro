import { CompanyBaseRouter } from "@modules/company-service/routes/CompanyBaseRouter";
import { InstantiationError } from "@errors/InstantiationError";
import { CompanyRouter } from "@modules/company-service/routes/company/CompanyRouter";
import { CompanyMetricsRouter } from "@modules/company-service/routes/metrics/CompanyMetricsRouter";

jest.mock("express", (): any =>
{
    const originalModule: any = jest.requireActual("express");

    const mockRouter = {
        use: jest.fn()
    };

    const Router = jest.fn(() => mockRouter);

    return {
        ...originalModule,
        Router,
        __mockRouterInstance: mockRouter
    };
});

jest.mock("@modules/company-service/routes/company/CompanyRouter", () => ({
    CompanyRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/company-service/routes/metrics/CompanyMetricsRouter", () => ({
    CompanyMetricsRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("CompanyBaseRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void =>
    {
        expect((): CompanyBaseRouter => new CompanyBaseRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): CompanyBaseRouter => new CompanyBaseRouter((): void =>
        {
        })).toThrow(
            "Error: Instantiation failed: Use CompanyBaseRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void =>
    {
        CompanyBaseRouter.getInstance();
        const companyRouterInstance: CompanyRouter = CompanyRouter.getInstance();
        const companyMetricsRouterInstance: CompanyMetricsRouter = CompanyMetricsRouter.getInstance();

        companyRouterInstance.getRouter();
        companyMetricsRouterInstance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/metrics", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void =>
    {
        const instance1: CompanyBaseRouter = CompanyBaseRouter.getInstance();
        const instance2: CompanyBaseRouter = CompanyBaseRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});
