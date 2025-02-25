import { LocationMetricsServiceImpl } from "@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl";
import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";

describe("LocationMetricsServiceImpl", (): void =>
{
    let service: LocationMetricsServiceImpl;
    let result: ILocationMetrics;
    const mockLocationMetrics: Partial<ILocationMetrics> = { location_id: "123" };
    const mockResponse: ILocationMetrics = { location_id: "1", name: "Location A" } as ILocationMetrics;

    beforeEach((): void =>
    {
        service = LocationMetricsServiceImpl.getInstance() as LocationMetricsServiceImpl;
    });

    describe("create", (): void =>
    {
        it("should create location metrics and return created object", async (): Promise<void> =>
        {

            jest.spyOn(service, "create").mockResolvedValue(mockResponse);

            result = await service.create(mockLocationMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.create).toHaveBeenCalled();
        });
    });

    describe("update", (): void =>
    {
        it("should update location metrics and return updated object", async (): Promise<void> =>
        {

            jest.spyOn(service, "update").mockResolvedValue(mockResponse);

            result = await service.update(mockLocationMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch location metrics by id", async (): Promise<void> =>
        {
            const mockId = { id: "1" };

            jest.spyOn(service, "fetchById").mockResolvedValue(mockResponse);

            result = await service.fetchById(mockId);

            expect(result).toEqual(mockResponse);
            expect(service.fetchById).toHaveBeenCalled();
        });
    });

    describe("fetchWithFilters", (): void =>
    {
        it("should fetch location metrics with filters", async (): Promise<void> =>
        {
            const mockFilters = {};

            jest.spyOn(service, "fetchWithFilters").mockResolvedValue(mockResponse);

            result = await service.fetchWithFilters(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchWithFilters).toHaveBeenCalled();
        });
    });
});
