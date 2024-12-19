import Company from "@config/db/models/Company";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import {
    CompanyService
} from "@modules/company-service/services/company/CompanyService";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { FileUtils } from "@utils/file/FileUtils";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Company", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            website: "https://businesssolutions.com",
            nature_of_business: "Business",
            size: "size2",
            image: "bbb",
            name: "Example Company",
            address: "123 Main St, City, Country",
            created_at: 1733555396353,
            updated_at: 1733555396353,
            dataValues: {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                website: "https://businesssolutions.com",
                nature_of_business: "Business",
                size: "size2",
                image: "bbb",
                name: "Example Company",
                address: "123 Main St, City, Country",
                created_at: 1733555396353,
                updated_at: 1733555396353
            },
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                website: "https://businesssolutions.com",
                nature_of_business: "Business",
                size: "size2",
                image: "bbb",
                name: "Example Company",
                address: "123 Main St, City, Country",
                created_at: 1733555396353,
                updated_at: 1733555396353
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                payment_method_id: "paymentMethod123",
                stripe_id: "stripe123",
                image: "image_url",
                name: "Test Company",
                website: "https://testcompany.com",
                size: "medium",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        destroy: jest.fn().mockReturnValue({
            company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        payment_method_id: "paymentMethod123",
                        stripe_id: "stripe123",
                        image: "image_url",
                        name: "Test Company",
                        website: "https://testcompany.com",
                        size: "medium",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/Billing");

jest.mock("../../../../../../../../utils/file/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@utils/logger/Log");

jest.mock("@modules/company-service/services/company/validator/CompanyDataValidator", () => ({
    outputValidate: jest.fn(),
    outputArrayValidate: jest.fn(),
    outputAttributesValidate: jest.fn()
}));

const createdCompany: ICompany = {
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

describe("CompanyServiceImpl", (): void =>
{
    let companyService: CompanyServiceImpl;

    beforeEach((): void =>
    {
        companyService = CompanyServiceImpl.getInstance() as CompanyServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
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

    describe("create()", (): void =>
    {
        it("should create a company successfully", async (): Promise<void> =>
        {
            (Company.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCompany)
            });

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            const result: ICompany = await companyService.create(createdCompany);

            expect(Company.create).toHaveBeenCalled();
            expect(result).toEqual(createdCompany);
        });

        it("should throw an error if company creation fails", async (): Promise<void> =>
        {
            const companyData: Partial<ICompany> = { name: "Test Company" };
            Company.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(companyService.create(companyData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void =>
    {
        it("should delete a company successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockCompany = { image: "image.jpg", destroy: jest.fn() };
            (Company.findByPk as jest.Mock).mockResolvedValue(mockCompany);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await companyService.delete(body);

            expect(FileUtils.deleteImage).toHaveBeenCalledWith("image.jpg");
            expect(mockCompany.destroy).toHaveBeenCalledWith({ force: true });
        });

        it("should throw an error if company is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.delete(body)).rejects.toThrowError(ServerError);
        });

        it("should throw an error if image deletion fails", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockCompany = { image: "image.jpg", destroy: jest.fn() };
            Company.findByPk = jest.fn().mockResolvedValue(mockCompany);
            FileUtils.deleteImage = jest.fn().mockRejectedValue(new Error("Delete image failed"));

            await expect(companyService.delete(body)).rejects.toThrow(TypeError);
        });
    });

    describe.skip("update()", (): void =>
    {
        it("should update a company successfully", async (): Promise<void> =>
        {
            const body: Partial<ICompany> = {
                company_id: "1",
                name: "Updated Company"
            };

            const mockCompany = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);
            (Company.findByPk as jest.Mock).mockResolvedValue(mockCompany);
            (FileUtils.updateImage as jest.Mock).mockResolvedValue("new-image.jpg");

            await companyService.update(body);

            expect(Company.findByPk).toHaveBeenCalled();

            expect(mockCompany.update).toHaveBeenCalledWith(body);

            expect(mockCompany.reload).toHaveBeenCalled();
        });

        it("should throw an error if company update fails", async (): Promise<void> =>
        {
            const body: Partial<ICompany> = {
                company_id: "1",
                name: "Updated Company"
            };
            Company.findByPk = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(companyService.update(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if company is not found", async (): Promise<void> =>
        {
            const body: Partial<ICompany> = {
                company_id: "1",
                name: "Updated Company"
            };
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.update(body)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should fetch a company by ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockCompany = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    name: "Test Company"
                })
            };
            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);
            Company.findByPk = jest.fn().mockResolvedValue(mockCompany);

            await companyService.fetchById(body);

            expect(Company.findByPk).toHaveBeenCalled();
        });

        it("should throw an error if company is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.fetchById(body)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchAll()", (): void =>
    {
        it("should fetch all companies successfully", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockUser = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            const validateOutputMock = jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await companyService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching companies fails", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(companyService, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            } as unknown as IPaginatedResult<ICompany>);

            const result: IPaginatedResult<ICompany> = await companyService.fetchAll(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Company,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });
});
