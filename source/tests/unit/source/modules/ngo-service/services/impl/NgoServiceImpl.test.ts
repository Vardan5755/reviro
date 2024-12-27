import Ngo from "@config/db/models/Ngo";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { INgo } from "@modules/ngo-service/services/io/INgo";
import { NgoServiceImpl } from "@modules/ngo-service/services/impl/NgoServiceImpl";
import { NgoService } from "@modules/ngo-service/services/NgoService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Ngo", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            created_at: Date.now(),
            updated_at: Date.now(),
            dataValues: {
                ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            toJSON: jest.fn().mockReturnValue({
                ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        destroy: jest.fn().mockReturnValue({
            ngo_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ]
        ])
    };
});

jest.mock("@utils/logger/Log");

const createdNgo = {
    ngo_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("NgoServiceImpl", (): void =>
{
    let ngoService: NgoServiceImpl;

    beforeEach((): void =>
    {
        ngoService = NgoServiceImpl.getInstance() as NgoServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: NgoService = NgoServiceImpl.getInstance();
            const instance2: NgoService = NgoServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): NgoServiceImpl => new NgoServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { reviewer_id: "1" };
            Ngo.findByPk = jest.fn().mockResolvedValue(null);

            await expect(ngoService.fetchById(body)).rejects.toThrow("\"reviewer_id\" is required");
        });

        it("should fetch a ngo by ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);
            Ngo.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await ngoService.fetchById(body);

            expect(Ngo.findOne).toHaveBeenCalled();
        });
    });

    describe("fetchByCompanyId()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };

            Ngo.findAll = jest.fn().mockResolvedValue(null);

            await expect(ngoService.fetchByCompanyId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Cannot read properties of null (reading 'length')")
            );
        });

        it("should fetch a ngo by Company ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ngo_id: 1,
                        company_id: "1",
                        location_id: "123",
                        user_id: "456",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ];

            jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);

            Ngo.findAll = jest.fn().mockResolvedValue(mockLocation);

            await ngoService.fetchByCompanyId(body);

            expect(Ngo.findAll).toHaveBeenCalledWith({ where: { company_id: body.id } });
        });
    });

    describe("fetchByLocationId()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };

            Ngo.findAll = jest.fn().mockResolvedValue(null);

            await expect(ngoService.fetchByLocationId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Cannot read properties of null (reading 'length')")
            );
        });

        it("should fetch a ngo by Location ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ngo_id: 1,
                        company_id: "1",
                        location_id: "123",
                        user_id: "456",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ];

            jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);

            Ngo.findAll = jest.fn().mockResolvedValue(mockLocation);

            await ngoService.fetchByLocationId(body);

            expect(Ngo.findAll).toHaveBeenCalledWith({ where: { location_id: body.id } });
        });
    });

    describe("create()", (): void =>
    {
        it("should create a ngo successfully", async (): Promise<void> =>
        {
            jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);

            const result: INgo = await ngoService.create({
                location_id: "test_location_id",
                company_id: "test_company_id",
                user_id: "test_user_id"
            });

            expect(Ngo.create).toHaveBeenCalledWith({
                location_id: "test_location_id",
                company_id: "test_company_id",
                user_id: "test_user_id"
            });
            expect(result).toEqual(createdNgo);
        });

        it("should throw an error if ngo creation fails", async (): Promise<void> =>
        {
            const ngoData: Partial<INgo> = { company_id: "Test Company" };
            Ngo.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(ngoService.create(ngoData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Ngo.destroy = jest.fn().mockResolvedValue(null);

            await expect(ngoService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Ngo.destroy = jest.fn().mockResolvedValue(0);

            await expect(ngoService.delete(body)).rejects.toThrow(ServerError);
            await expect(ngoService.delete(body)).rejects.toThrow("Ngo with ID 1 not found.");
        });
    });

    describe("update()", (): void =>
    {
        it("should update a ngo successfully", async (): Promise<void> =>
        {
            const body: Partial<INgo> = {
                ngo_id: "1"
            };

            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);
            (Ngo.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await ngoService.update(body);

            expect(Ngo.update).toHaveBeenCalled();
        });

        it("should throw an error if ngo update fails", async (): Promise<void> =>
        {
            const body: Partial<INgo> = {
                ngo_id: "1"
            };
            Ngo.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(ngoService.update(body)).rejects.toThrow(ServerError);
            await expect(ngoService.update(body)).rejects.toThrow("Failed to create ngo with error:  Update failed");
        });
    });

    describe("fetchAll()", (): void =>
    {
        it("should fetch all ngos successfully", async (): Promise<void> =>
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

            const validateOutputMock = jest.spyOn(ngoService, "validateOutput").mockReturnValue(createdNgo);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await ngoService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching ngos fails", async (): Promise<void> =>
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

            const validateOutputMock = jest.spyOn(ngoService, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            } as unknown as IPaginatedResult<INgo>);

            const result: IPaginatedResult<INgo> = await ngoService.fetchAll(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Ngo,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });
});
