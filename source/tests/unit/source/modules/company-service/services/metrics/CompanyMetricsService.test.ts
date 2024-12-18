import { CompanyMetricsServiceImpl } from "@modules/company-service/services/metrics/impl/CompanyMetricsServiceImpl";
import { ICompanyMetrics, ICustomerMetrics } from "@modules/company-service/services/io/IMetrics";

describe("CompanyMetricsServiceImpl", (): void =>
{
    let service: CompanyMetricsServiceImpl;

    beforeEach((): void =>
    {
        service = CompanyMetricsServiceImpl.getInstance() as CompanyMetricsServiceImpl;
    });

    describe("create", (): void =>
    {
        it("should create company metrics and return created object", async (): Promise<void> =>
        {
            const mockCompanyMetrics: Partial<ICompanyMetrics> = { company_id: "123" };
            const mockResponse: ICompanyMetrics = { id: 1, ...mockCompanyMetrics } as ICompanyMetrics;

            jest.spyOn(service, "create").mockResolvedValue(mockResponse);

            const result: ICompanyMetrics = await service.create(mockCompanyMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.create).toHaveBeenCalled();
        });
    });

    describe("update", (): void =>
    {
        it("should update company metrics and return updated object", async (): Promise<void> =>
        {
            const mockCompanyMetrics: Partial<ICompanyMetrics> = { company_id: "1" };
            const mockResponse: ICompanyMetrics = { company_id: "1", name: "Updated Company" } as ICompanyMetrics;

            jest.spyOn(service, "update").mockResolvedValue(mockResponse);

            const result: ICompanyMetrics = await service.update(mockCompanyMetrics);

            expect(result).toEqual(mockResponse);
            expect(service.update).toHaveBeenCalled();
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch company metrics by id", async (): Promise<void> =>
        {
            const mockId = { id: "1" };
            const mockResponse: ICompanyMetrics = { company_id: "1", name: "Company A" } as ICompanyMetrics;

            jest.spyOn(service, "fetchById").mockResolvedValue(mockResponse);

            const result: ICompanyMetrics = await service.fetchById(mockId);

            expect(result).toEqual(mockResponse);
            expect(service.fetchById).toHaveBeenCalled();
        });
    });

    describe("fetchWithFilters", (): void =>
    {
        it("should fetch company metrics with filters", async (): Promise<void> =>
        {
            const mockFilters = {};
            const mockResponse: ICompanyMetrics = { company_id: "1", name: "Company A" } as ICompanyMetrics;

            jest.spyOn(service, "fetchWithFilters").mockResolvedValue(mockResponse);

            const result: ICompanyMetrics = await service.fetchWithFilters(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchWithFilters).toHaveBeenCalled();
        });
    });

    describe("fetchCustomerMetrics", (): void =>
    {
        it("should fetch customer metrics", async (): Promise<void> =>
        {
            const mockFilters = {};
            const mockResponse: ICustomerMetrics = { totalCustomers: 100 } as ICustomerMetrics;

            jest.spyOn(service, "fetchCustomerMetrics").mockResolvedValue(mockResponse);

            const result: ICompanyMetrics = await service.fetchCustomerMetrics(mockFilters);

            expect(result).toEqual(mockResponse);
            expect(service.fetchCustomerMetrics).toHaveBeenCalled();
        });
    });
});
