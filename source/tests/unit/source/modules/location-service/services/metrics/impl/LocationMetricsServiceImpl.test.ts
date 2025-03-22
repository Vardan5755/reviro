import { LocationMetricsServiceImpl } from "@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";
import {
    LocationMetricsService
} from "@modules/location-service/services/metrics/LocationMetricsService";
import {
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";

jest.mock("@config/db/models/LocationMetrics", () =>
{
    const locationMetrics = {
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
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...locationMetrics
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...locationMetrics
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
                        ...locationMetrics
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
            const instance1: LocationMetricsService = LocationMetricsServiceImpl.getInstance();
            const instance2: LocationMetricsService = LocationMetricsServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): LocationMetricsServiceImpl => new LocationMetricsServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("validateOutput method", (): void =>
    {
        const mockLocation = { location_id: "123", total_good: 10 };

        it("should return validated data when validation passes", (): void =>
        {
            const validationResult = { error: null, value: mockLocation };

            LocationMetricsDataValidator.outputValidate = jest.fn().mockReturnValue(validationResult);

            const result = service["validateOutput"](mockLocation) as ILocationMetrics;

            expect(result).toEqual(mockLocation);

            expect(LocationMetricsDataValidator.outputValidate).toHaveBeenCalledWith(mockLocation);
        });

        it("should throw a ValidationError if validation fails", (): void =>
        {
            const validationError = new Error("Invalid data");

            LocationMetricsDataValidator.outputValidate = jest.fn().mockReturnValue({
                error: validationError,
                value: null
            });

            expect(() => service["validateOutput"](mockLocation)).toThrow("Invalid data");

            expect(LocationMetricsDataValidator.outputValidate).toHaveBeenCalledWith(mockLocation);
        });

        it("should correctly handle an array of locations when validation passes", (): void =>
        {
            const mockLocations = [
                { location_id: "123", total_good: 10 },
                { location_id: "456", total_good: 5 }
            ];
            const validationResult = { error: null, value: mockLocations };

            LocationMetricsDataValidator.outputValidate = jest.fn().mockReturnValue(validationResult);

            const result = service["validateOutput"](mockLocations, ValidationTypes.SINGLE) as ILocationMetrics[];

            expect(result).toEqual(mockLocations);

            expect(LocationMetricsDataValidator.outputValidate).toHaveBeenCalledWith(mockLocations);
        });
    });

    describe("fetchWithFilters method", (): void =>
    {
        const params = { id: "1", days: 30 };

        it("should return chart data as is when 'days' is not provided", async (): Promise<void> =>
        {
            const mockMetricsData: ILocationMetrics = {
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                chart_data: [
                    { timestamp: Date.now() - 24 * 60 * 60 * 1000, good: 10, bad: 5 },
                    { timestamp: Date.now() - 24 * 60 * 60 * 1000, good: 8, bad: 6 }
                ]
            };

            const mockLocationMetricsInstance = {
                toJSON: jest.fn().mockReturnValue(mockMetricsData)
            };

            LocationMetrics.findOne = jest.fn().mockResolvedValue(mockLocationMetricsInstance);

            await service.fetchWithFilters(params);

            const fillMissingDaysSpy = jest.spyOn(service as any, "fillMissingDaysInRange");

            expect(fillMissingDaysSpy).not.toHaveBeenCalled();
        });

        it("should fetch location metrics with filters", async (): Promise<void> =>
        {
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

        it("should filter chart data based on date range", async (): Promise<void> =>
        {
            const start_date: number = Date.now() - 48 * 60 * 60 * 1000;
            const end_date: number = Date.now();

            const mockParams = { id: "123", start_date, end_date };
            const mockMetricsData: ILocationMetrics = {
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                chart_data: [
                    { timestamp: Date.now() - 24 * 60 * 60 * 1000, good: 10, bad: 5 },
                    { timestamp: Date.now() - 48 * 60 * 60 * 1000, good: 8, bad: 6 },
                    { timestamp: Date.now() - 72 * 60 * 60 * 1000, good: 7, bad: 3 }
                ]
            };

            const mockLocationMetricsInstance = {
                toJSON: jest.fn().mockReturnValue(mockMetricsData)
            };

            LocationMetrics.findOne = jest.fn().mockResolvedValue(mockLocationMetricsInstance);

            const fillMissingDaysSpy = jest.spyOn(service as any, "fillMissingDaysInRange");

            await service.fetchWithFilters(mockParams);

            expect(fillMissingDaysSpy).toHaveBeenCalled();
        });

        it("should throw ServerError if metrics fetch fails", async (): Promise<void> =>
        {
            LocationMetrics.findOne = jest.fn().mockRejectedValue(new Error("Some error"));

            await expect(service.fetchWithFilters(params)).rejects.toThrow(ServerError);
        });

        it("should return empty object if no metrics found", async (): Promise<void> =>
        {
            LocationMetrics.findOne = jest.fn().mockResolvedValue(null);

            const result: ILocationMetrics = await service.fetchWithFilters(params);

            expect(result).toEqual({});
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
        const body: Partial<ILocationMetrics> = {
            location_id: "1"
        };

        it("should update a ngo successfully", async (): Promise<void> =>
        {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);
            (LocationMetrics.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await service.update(body);

            expect(LocationMetrics.update).toHaveBeenCalled();
        });

        it("should throw an error if location metrics is not found", async (): Promise<void> =>
        {
            (LocationMetrics.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if ngo update fails", async (): Promise<void> =>
        {
            LocationMetrics.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(service.update(body)).rejects.toThrow(ServerError);
            await expect(service.update(body)).rejects.toThrow("Failed to create location metrics with error:  Update failed");
        });

        it("should throw an error if ngo with the given id is not found", async (): Promise<void> =>
        {
            LocationMetrics.update = jest.fn().mockResolvedValue([
                0,
                []
            ]);

            await expect(service.update(body)).rejects.toThrow(ServerError);
            await expect(service.update(body)).rejects.toThrow("Location metrics with location ID undefined not found.");
        });
    });

    describe("fetchById()", (): void =>
    {
        const body = { id: "1" };

        it("should throw an error if location metrics is not found", async (): Promise<void> =>
        {
            LocationMetrics.findByPk = jest.fn().mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            const errorMessage = "Database error";

            LocationMetrics.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get location metrics by location id with error:  ${errorMessage}`)
            );
        });

        it("should fetch a locationMetrics by ID successfully", async (): Promise<void> =>
        {
            const body = { location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            const mockLocationMetrics = {
                toJSON: jest.fn().mockReturnValue({
                    ...createdLocationMetrics
                })
            };

            LocationMetrics.findOne = jest.fn().mockResolvedValue(mockLocationMetrics);

            jest.spyOn(service, "validateOutput").mockReturnValue(createdLocationMetrics);

            const result: ILocationMetrics = await service.fetchById(body);

            expect(mockLocationMetrics.toJSON).toHaveBeenCalled();

            expect(service.validateOutput).toHaveBeenCalledWith(createdLocationMetrics);

            expect(result).toHaveProperty("location_id", "394efe7c-5fb3-4b62-a955-7d3f96b983cd");
            expect(result.total_good).toBe(1);
        });
    });

    describe("fillMissingDays method", (): void =>
    {
        it("should fill missing days correctly", (): void =>
        {
            const chartData = [{ timestamp: Date.now(), good: 10, bad: 5 }];
            const cutoffTime: number = Date.now() - 30 * 24 * 60 * 60 * 1000;
            const endDate: number = Date.now();
            const filledData: any[] = service["fillMissingDaysInRange"](chartData, cutoffTime, endDate);

            expect(filledData).toHaveLength(31);
        });

        it("should use existing data's timestamp when matching days", (): void =>
        {
            const specificTimestamp: number = Date.now();
            const chartData = [{ timestamp: specificTimestamp, good: 10, bad: 5 }];
            const cutoffTime: number = specificTimestamp - 24 * 60 * 60 * 1000;
            const days: number = 2;

            const endDate: number = cutoffTime + (days * 24 * 60 * 60 * 1000);

            const filledData: any[] = service["fillMissingDaysInRange"](chartData, cutoffTime, endDate);

            expect(filledData).toHaveLength(3);
            expect(filledData[1].timestamp).toBe(specificTimestamp);
            expect(filledData[1].good).toBe(10);
            expect(filledData[1].bad).toBe(5);
        });
    });
});
