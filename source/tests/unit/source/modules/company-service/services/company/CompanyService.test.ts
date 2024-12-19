import { IById } from "@common/io/ICustomService";
import {
    CompanyService
} from "@modules/company-service/services/company/CompanyService";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("CompanyService", (): void =>
{
    let companyService: CompanyService;

    beforeEach((): void =>
    {
        companyService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as CompanyService;
    });

    describe("create", (): void =>
    {
        it("should create a company successfully", async (): Promise<void> =>
        {
            const body: Partial<ICompany> = { name: "Test Company" };
            const options: FindOptions = {};
            const createdCompany: ICompany = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                payment_method_id: "paymentMethod123",
                stripe_id: "stripe123",
                image: "image_url",
                name: "Test Company",
                website: "https://testcompany.com",
                size: "medium",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockCreate.mockResolvedValue(createdCompany);

            const result: ICompany = await companyService.create(body, options);

            expect(result).toEqual(createdCompany);
            expect(mockCreate).toHaveBeenCalledWith(body, options);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a company successfully", async (): Promise<void> =>
        {
            const body: Partial<ICompany> = { name: "Updated Company" };
            const options: FindOptions = { where: { id: "123" } };
            const updatedCompany: ICompany = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                payment_method_id: "paymentMethod123",
                stripe_id: "stripe123",
                image: "image_url",
                name: "Test Company",
                website: "https://testcompany.com",
                size: "medium",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockUpdate.mockResolvedValue(updatedCompany);

            const result: ICompany = await companyService.update(body, options);

            expect(result).toEqual(updatedCompany);
            expect(mockUpdate).toHaveBeenCalledWith(body, options);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a company by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };
            const options: FindOptions = {};
            const company: ICompany = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                payment_method_id: "paymentMethod123",
                stripe_id: "stripe123",
                image: "image_url",
                name: "Test Company",
                website: "https://testcompany.com",
                size: "medium",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchById.mockResolvedValue(company);

            const result: ICompany = await companyService.fetchById(params, options);

            expect(result).toEqual(company);
            expect(mockFetchById).toHaveBeenCalledWith(params, options);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all companies with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<ICompany> = {
                data: [
                    {
                        id: "123",
                        company_id: "company123",
                        customer_id: "customer123",
                        payment_method_id: "paymentMethod123",
                        stripe_id: "stripe123",
                        image: "image_url",
                        name: "Test Company",
                        website: "https://testcompany.com",
                        size: "medium",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    }
                ],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchAll.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<ICompany> = await companyService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
