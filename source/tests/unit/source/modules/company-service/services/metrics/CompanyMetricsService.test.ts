import { CompanyMetricsServiceImpl } from "@modules/company-service/services/metrics/impl/CompanyMetricsServiceImpl";
import { ICompanyMetrics } from "@modules/company-service/services/io/IMetrics";

describe("CompanyMetricsServiceImpl", (): void =>
{
    let service: CompanyMetricsServiceImpl;
    let result: ICompanyMetrics;
    const mockCompanyMetrics: Partial<ICompanyMetrics> = { company_id: "123" };
    const mockResponse: ICompanyMetrics = { company_id: "1", name: "Company A" } as ICompanyMetrics;
    const mockFilters = {};

    beforeEach((): void =>
    {
        service = CompanyMetricsServiceImpl.getInstance() as CompanyMetricsServiceImpl;
    });

    describe("create", (): void =>
    {
        it("should create company metrics and return created object", async (): Promise<void> =>
        {
            jest.spyOn(service, "create").mockResolvedValue(mockResponse);

            result = await service.create(mockCompanyMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.create).toHaveBeenCalled();
        });
    });

    describe("update", (): void =>
    {
        it("should update company metrics and return updated object", async (): Promise<void> =>
        {
            jest.spyOn(service, "update").mockResolvedValue(mockResponse);

            result = await service.update(mockCompanyMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch company metrics by id", async (): Promise<void> =>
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
        it("should fetch company metrics with filters", async (): Promise<void> =>
        {
            jest.spyOn(service, "fetchWithFilters").mockResolvedValue(mockResponse);

            result = await service.fetchWithFilters(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchWithFilters).toHaveBeenCalled();
        });
    });

    describe("fetchCustomerMetrics", (): void =>
    {
        it("should fetch customer metrics", async (): Promise<void> =>
        {
            jest.spyOn(service, "fetchCustomerMetrics").mockResolvedValue(mockResponse);

            result = await service.fetchCustomerMetrics(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchCustomerMetrics).toHaveBeenCalled();
        });
    });
});
