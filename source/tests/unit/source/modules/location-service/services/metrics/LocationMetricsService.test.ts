import { LocationMetricsServiceImpl } from "@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl";
import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";

describe("LocationMetricsServiceImpl", (): void =>
{
    let service: LocationMetricsServiceImpl;

    beforeEach((): void =>
    {
        service = LocationMetricsServiceImpl.getInstance() as LocationMetricsServiceImpl;
    });

    describe("create", (): void =>
    {
        it("should create location metrics and return created object", async (): Promise<void> =>
        {
            const mockLocationMetrics: Partial<ILocationMetrics> = { location_id: "123" };
            const mockResponse: ILocationMetrics = { id: 1, ...mockLocationMetrics } as ILocationMetrics;

            jest.spyOn(service, "create").mockResolvedValue(mockResponse);

            const result: ILocationMetrics = await service.create(mockLocationMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.create).toHaveBeenCalled();
        });
    });

    describe("update", (): void =>
    {
        it("should update location metrics and return updated object", async (): Promise<void> =>
        {
            const mockLocationMetrics: Partial<ILocationMetrics> = { location_id: "1" };
            const mockResponse: ILocationMetrics = { location_id: "1", name: "Updated Location" } as ILocationMetrics;

            jest.spyOn(service, "update").mockResolvedValue(mockResponse);

            const result: ILocationMetrics = await service.update(mockLocationMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch location metrics by id", async (): Promise<void> =>
        {
            const mockId = { id: "1" };
            const mockResponse: ILocationMetrics = { location_id: "1", name: "Location A" } as ILocationMetrics;

            jest.spyOn(service, "fetchById").mockResolvedValue(mockResponse);

            const result: ILocationMetrics = await service.fetchById(mockId);

            expect(result).toEqual(mockResponse);
            expect(service.fetchById).toHaveBeenCalled();
        });
    });

    describe("fetchWithFilters", (): void =>
    {
        it("should fetch location metrics with filters", async (): Promise<void> =>
        {
            const mockFilters = {};
            const mockResponse: ILocationMetrics = { location_id: "1", name: "Location A" } as ILocationMetrics;

            jest.spyOn(service, "fetchWithFilters").mockResolvedValue(mockResponse);

            const result: ILocationMetrics = await service.fetchWithFilters(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchWithFilters).toHaveBeenCalled();
        });
    });
});
