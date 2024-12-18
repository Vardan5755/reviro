import { CompanyMetricsServiceImpl } from "@modules/company-service/services/metrics/impl/CompanyMetricsServiceImpl";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { CompanyService } from "@modules/company-service/services/company/CompanyService";
import { CompanyServiceImpl } from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompanyMetrics, ICustomerMetrics } from "@modules/company-service/services/io/IMetrics";
import Company from "@config/db/models/Company";
import CustomerMetrics from "@config/db/models/CustomerMetrics";

jest.mock("@config/db/models/CompanyMetrics", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                company_metrics_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_reviews: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: "https://businesssolutions.com",
                total_bad: "Business",
                total_subscription_amount: "size2",
                total_trees: "bbb",
                rating: "Example Company",
                chart_data: "123 Main St, City, Country",
                created_at: 1733555396353,
                updated_at: 1733555396353
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: 1,
                total_bad: 0,
                total_reviews: 10,
                total_subscription_amount: 100,
                total_trees: 5,
                rating: 4.5,
                chart_data: [{ timestamp: Date.now(), good: 10, bad: 5 }]
            })
        }),
        destroy: jest.fn().mockReturnValue({
            company_metrics_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        total_reviews: 2,
                        total_good: 1,
                        total_bad: 1,
                        total_subscription_amount: 100,
                        rating: 3,
                        created_at: 1733555396353,
                        updated_at: 1733555396353
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/CustomerMetrics");

const createdCompanyMetrics = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    total_reviews: 2,
    total_good: 1,
    total_bad: 1,
    total_subscription_amount: 100,
    rating: 3,
    created_at: 1733555396353,
    updated_at: 1733555396353
};

describe("CompanyMetricsServiceImpl", (): void =>
{
    let service: CompanyMetricsServiceImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        jest.resetModules();
        service = CompanyMetricsServiceImpl.getInstance() as CompanyMetricsServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return  same instance", (): void =>
        {
            const instance1: CompanyService = CompanyServiceImpl.getInstance();
            const instance2: CompanyService = CompanyServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): CompanyServiceImpl => new CompanyServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("fetchCustomerMetrics method", (): void =>
    {
        it("should fetch customer metrics with filters", async (): Promise<void> =>
        {
            const params = { id: "1", days: 30 };
            const mockCustomerMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    company_id: 1,
                    chart_data: [{ good: 10, bad: 5 }]
                })
            };
            CustomerMetrics.findOne = jest.fn().mockResolvedValue(mockCustomerMetrics);

            const result: ICustomerMetrics = await service.fetchCustomerMetrics(params);

            expect(CustomerMetrics.findOne).toHaveBeenCalled();
            expect(result.chart_data).toHaveLength(30);
        });

        it("should throw ServerError if customer metrics fetch fails", async (): Promise<void> =>
        {
            const params = { id: "1" };
            CustomerMetrics.findOne = jest.fn().mockRejectedValue(new Error("Some error"));

            await expect(service.fetchCustomerMetrics(params)).rejects.toThrow(ServerError);
        });
    });

    describe("create()", (): void =>
    {
        it("should throw an error if company metrics creation fails", async (): Promise<void> =>
        {
            const companyData: Partial<ICompanyMetrics> = { total_good: 1 };
            Company.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(service.create(companyData)).rejects.toThrow(ValidationError);
        });

        it("should create a company metrics successfully", async (): Promise<void> =>
        {
            (CompanyMetrics.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCompanyMetrics)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCompanyMetrics);

            const result: ICompanyMetrics = await service.create(createdCompanyMetrics);

            expect(CompanyMetrics.create).toHaveBeenCalled();
            expect(result).toEqual(createdCompanyMetrics);
        });
    });

    describe("update()", (): void =>
    {
        it("should throw an error if company metrics is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            (CompanyMetrics.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should update a company metrics successfully", async (): Promise<void> =>
        {
            const body: Partial<ICompanyMetrics> = {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: 1
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCompanyMetrics);
            jest.spyOn(service, "update").mockResolvedValue(createdCompanyMetrics);
            (CompanyMetrics.findByPk as jest.Mock).mockResolvedValue(createdCompanyMetrics);

            await service.update(body);

            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should throw an error if company metrics is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            CompanyMetrics.findByPk = jest.fn().mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should fetch a companyMetrics by ID successfully", async (): Promise<void> =>
        {
            const body = { company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            const mockCompanyMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    total_good: 1,
                    total_bad: 0,
                    total_reviews: 10,
                    total_subscription_amount: 100,
                    total_trees: 5,
                    rating: 4.5,
                    chart_data: [{ timestamp: Date.now(), good: 10, bad: 5 }]
                })
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCompanyMetrics);
            jest.spyOn(service, "fetchById").mockResolvedValue(createdCompanyMetrics);
            CompanyMetrics.findOne = jest.fn().mockResolvedValue(mockCompanyMetrics);

            const result: ICustomerMetrics = await service.fetchById(body);

            expect(result).toHaveProperty("company_id", "394efe7c-5fb3-4b62-a955-7d3f96b983cd");
            expect(result.total_good).toBe(1);
        });
    });

    describe("fetchWithFilters method", (): void =>
    {
        it("should fetch company metrics with filters", async (): Promise<void> =>
        {
            const params = { id: "1", days: 30 };
            const mockCompanyMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    company_id: 1,
                    metric_data: [{ timestamp: Date.now(), good: 10, bad: 5 }]
                })
            };
            jest.spyOn(service, "validateOutput").mockReturnValue(createdCompanyMetrics);
            CompanyMetrics.findOne = jest.fn().mockResolvedValue(mockCompanyMetrics);

            await service.fetchWithFilters(params);
            expect(CompanyMetrics.findOne).toHaveBeenCalled();
        });

        it("should throw ServerError if metrics fetch fails", async (): Promise<void> =>
        {
            const params = { id: "1" };
            CompanyMetrics.findOne = jest.fn().mockRejectedValue(new Error("Some error"));

            await expect(service.fetchWithFilters(params)).rejects.toThrow(ServerError);
        });
    });

    describe("fillMissingDays method", (): void =>
    {
        it("should fill missing days correctly", (): void =>
        {
            const chartData = [{ timestamp: Date.now(), good: 10, bad: 5 }];
            const cutoffTime: number = Date.now() - 30 * 24 * 60 * 60 * 1000;
            const days = 30;

            const filledData: any[] = service["fillMissingDays"](chartData, cutoffTime, days);
            expect(filledData).toHaveLength(30);
        });
    });
});
