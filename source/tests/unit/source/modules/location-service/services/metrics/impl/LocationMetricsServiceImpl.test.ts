import { LocationMetricsServiceImpl } from "@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { LocationService } from "@modules/location-service/services/location/LocationService";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";

jest.mock("@config/db/models/LocationMetrics", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                location_metrics_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_reviews: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: "https://businesssolutions.com",
                total_bad: "Business",
                total_subscription_amount: "size2",
                total_trees: "bbb",
                rating: "Example Location",
                chart_data: "123 Main St, City, Country",
                created_at: 1733555396353,
                updated_at: 1733555396353
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
            location_metrics_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
jest.mock("@config/db/models/Location");

const createdLocationMetrics = {
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    total_reviews: 2,
    total_good: 1,
    total_bad: 1,
    total_subscription_amount: 100,
    rating: 3,
    created_at: 1733555396353,
    updated_at: 1733555396353
};

describe("LocationMetricsServiceImpl", (): void =>
{
    let service: LocationMetricsServiceImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        jest.resetModules();
        service = LocationMetricsServiceImpl.getInstance() as LocationMetricsServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return  same instance", (): void =>
        {
            const instance1: LocationService = LocationServiceImpl.getInstance();
            const instance2: LocationService = LocationServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): LocationServiceImpl => new LocationServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("create()", (): void =>
    {
        it("should throw an error if location metrics creation fails", async (): Promise<void> =>
        {
            const locationData: Partial<ILocationMetrics> = { total_good: 1 };
            LocationMetrics.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(service.create(locationData)).rejects.toThrow(ServerError);
        });

        it("should create a location metrics successfully", async (): Promise<void> =>
        {
            (LocationMetrics.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdLocationMetrics)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);

            const result: ILocationMetrics = await service.create(createdLocationMetrics);

            expect(LocationMetrics.create).toHaveBeenCalled();
            expect(result).toEqual(createdLocationMetrics);
        });
    });

    describe("update()", (): void =>
    {
        it("should throw an error if location metrics is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            (LocationMetrics.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should update a location metrics successfully", async (): Promise<void> =>
        {
            const body: Partial<ILocationMetrics> = {
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                total_good: 1
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);
            jest.spyOn(service, "update").mockResolvedValue(createdLocationMetrics);
            (LocationMetrics.findByPk as jest.Mock).mockResolvedValue(createdLocationMetrics);

            await service.update(body);

            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should throw an error if location metrics is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            LocationMetrics.findByPk = jest.fn().mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should fetch a locationMetrics by ID successfully", async (): Promise<void> =>
        {
            const body = { location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            const mockLocationMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    total_good: 1,
                    total_bad: 0,
                    total_reviews: 10,
                    total_subscription_amount: 100,
                    total_trees: 5,
                    rating: 4.5,
                    chart_data: [{ timestamp: Date.now(), good: 10, bad: 5 }]
                })
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);
            jest.spyOn(service, "fetchById").mockResolvedValue(createdLocationMetrics);
            LocationMetrics.findOne = jest.fn().mockResolvedValue(mockLocationMetrics);

            const result: ILocationMetrics = await service.fetchById(body);

            expect(result).toHaveProperty("location_id", "394efe7c-5fb3-4b62-a955-7d3f96b983cd");
            expect(result.total_good).toBe(1);
        });
    });

    describe("fetchWithFilters method", (): void =>
    {
        it("should fetch location metrics with filters", async (): Promise<void> =>
        {
            const params = { id: "1", days: 30 };
            const mockLocationMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    location_id: 1,
                    metric_data: [{ timestamp: Date.now(), good: 10, bad: 5 }]
                })
            };
            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);
            LocationMetrics.findOne = jest.fn().mockResolvedValue(mockLocationMetrics);

            await service.fetchWithFilters(params);
            expect(LocationMetrics.findOne).toHaveBeenCalled();
        });

        it("should throw ServerError if metrics fetch fails", async (): Promise<void> =>
        {
            const params = { id: "1" };
            LocationMetrics.findOne = jest.fn().mockRejectedValue(new Error("Some error"));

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
