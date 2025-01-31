import { CompanyMetricsServiceImpl } from "@modules/company-service/services/metrics/impl/CompanyMetricsServiceImpl";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ICompanyMetrics, ICustomerMetrics } from "@modules/company-service/services/io/IMetrics";
import CustomerMetrics from "@config/db/models/CustomerMetrics";
import {
    CompanyMetricsService
} from "@modules/company-service/services/metrics/CompanyMetricsService";
import {IReview} from "@modules/review-service/services/io/IReview";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import {ValidationError} from "@errors/ValidationError";
import {ValidationTypes} from "@common/io/ResponseTypes";

jest.mock("@config/db/models/CompanyMetrics", () =>
{
    const companyMetrics = {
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
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...companyMetrics
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...companyMetrics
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
                        ...companyMetrics
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/CustomerMetrics");

const companyMetrics = {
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

    it("should throw ValidationError if validation fails", (): void => {
        const invalidCompanyData = {};

        jest.spyOn(CompanyMetricsDataValidator, "outputValidate").mockReturnValue({
            error: {
                message: "Invalid bulk data",
                name: "ValidationError",
                isJoi: false,
                details: [],
                annotate: ():string => "Detailed error message",
                _original: undefined,
            },
            value: null,
        });

        expect(():void => {
            service.validateOutput(invalidCompanyData, ValidationTypes.SINGLE);
        }).toThrow(ValidationError);

        expect(CompanyMetricsDataValidator.outputValidate).toHaveBeenCalledWith(invalidCompanyData);
    });

    describe('getInstance', (): void =>
    {
        it('should return the same instance', (): void =>
        {
            const instance1: CompanyMetricsService = CompanyMetricsServiceImpl.getInstance();
            const instance2: CompanyMetricsService = CompanyMetricsServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void =>
        {
            expect((): CompanyMetricsServiceImpl => new CompanyMetricsServiceImpl(Enforce)).toThrow(InstantiationError);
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

        it("should return an empty object if no metrics are found", async (): Promise<void> => {
            const params = { id: "1", days: 30 };

            CustomerMetrics.findOne = jest.fn().mockResolvedValue(null);

            const result: ICustomerMetrics = await service.fetchCustomerMetrics(params);

            expect(result).toEqual({});

            expect(CustomerMetrics.findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { customer_id: "1" },
                })
            );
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
        it("should throw a ServerError with detailed error information if company metrics creation fails", async (): Promise<void> => {
            const companyData: Partial<ICompanyMetrics> = { total_good: 1 };
            const mockError = {
                errors: [
                    { message: "Field 'total_good' is required", type: "ValidationError" },
                ],
            };

            (CompanyMetrics.create as jest.Mock).mockRejectedValue(mockError);

            await expect(service.create(companyData)).rejects.toThrow(ServerError);
            await expect(service.create(companyData)).rejects.toThrow(
                `Failed to create company metrics with error:  ${JSON.stringify(mockError.errors)}`
            );
        });

        it("should create a company metrics successfully", async (): Promise<void> =>
        {
            (CompanyMetrics.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(companyMetrics)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(companyMetrics);

            const result: ICompanyMetrics = await service.create(companyMetrics);

            expect(CompanyMetrics.create).toHaveBeenCalled();
            expect(result).toEqual(companyMetrics);
        });
    });

    describe("update()", (): void =>
    {
        it("should update a review successfully", async (): Promise<void> =>
        {
            const body: Partial<IReview> = {
                company_id: "1"
            };

            const mockCompanyMetrics = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(service, "validateOutput").mockReturnValue({ ...companyMetrics } as ICompanyMetrics);
            (CompanyMetrics.findByPk as jest.Mock).mockResolvedValue(mockCompanyMetrics);

            await service.update(body);

            expect(CompanyMetrics.update).toHaveBeenCalled();
        });

        it("should throw an error if review update fails", async (): Promise<void> =>
        {
            const body: Partial<ICompanyMetrics> = {
                company_id: "1"
            };
            CompanyMetrics.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(service.update(body)).rejects.toThrow("Failed to create company metrics with error:  Update failed");
        });

        it("should throw ServerError if no review is updated", async (): Promise<void> => {
            const body = { id: "123", name: "John Doe" };

             jest.spyOn(CompanyMetricsDataValidator, 'validateUpdateRequestBody').mockReturnValue({
                value: body,
                error: undefined
            });

            (CompanyMetrics.update as jest.Mock).mockResolvedValue([0, []]);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Company metrics with company ID 123 not found.`)
            );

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

        it("should throw an internal server error if there is a database error", async (): Promise<void> => {
            const body = { company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            const mockError = new Error("Database connection failed");
            CompanyMetrics.findOne = jest.fn().mockRejectedValue(mockError);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get company metrics by company id with error:  ${mockError.message}`)
            );

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
            await expect(service.fetchById(body)).rejects.toThrow("Failed to get company metrics by company id with error:  Database connection failed");
        });

        it("should validate and return the company metrics successfully", async (): Promise<void> => {
            const body = { company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            const mockCompanyMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    total_good: 1,
                }),
            };

            CompanyMetrics.findOne = jest.fn().mockResolvedValue(mockCompanyMetrics);

            const validateOutputSpy = jest.spyOn(service, "validateOutput").mockImplementation((output:{} | {}[]):{} | {}[] => output);

            const result: ICompanyMetrics = await service.fetchById(body);

            expect(result).toHaveProperty("company_id", "394efe7c-5fb3-4b62-a955-7d3f96b983cd");
            expect(result.total_good).toBe(1);

            expect(validateOutputSpy).toHaveBeenCalledWith({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: 1,
            });

            expect(mockCompanyMetrics.toJSON).toHaveBeenCalled();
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
            jest.spyOn(service, "validateOutput").mockReturnValue(companyMetrics);
            CompanyMetrics.findOne = jest.fn().mockResolvedValue(mockCompanyMetrics);

            await service.fetchWithFilters(params);
            expect(CompanyMetrics.findOne).toHaveBeenCalled();
        });

        it("should return an empty object if no metrics are found", async (): Promise<void> => {
            const params = { id: "1", days: 30 };

            CompanyMetrics.findOne = jest.fn().mockResolvedValue(null);

            const result:ICompanyMetrics = await service.fetchWithFilters(params);

            expect(result).toEqual({});

            expect(CompanyMetrics.findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { company_id: "1" },
                })
            );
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

        it("should use existing data's timestamp when matching days", (): void => {
            const specificTimestamp:number = Date.now();
            const chartData = [
                { timestamp: specificTimestamp, good: 10, bad: 5 }
            ];
            const cutoffTime: number = specificTimestamp -  24 * 60 * 60 * 1000;
            const days = 2;

            const filledData: any[] = service["fillMissingDays"](chartData, cutoffTime, days);

            expect(filledData).toHaveLength(2);
            expect(filledData[1].timestamp).toBe(specificTimestamp);
            expect(filledData[1].good).toBe(10);
            expect(filledData[1].bad).toBe(5);
        });

    });
});

function Enforce(): void
{
}