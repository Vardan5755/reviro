import { IById } from "@common/io/ICustomService";
import { INgo } from "@modules/ngo-service/services/io/INgo";
import { NgoService } from "@modules/ngo-service/services/NgoService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();
const mockFetchByCompanyId = jest.fn();
const mockFetchByLocationId = jest.fn();

describe("NgoService", (): void =>
{
    let ngoService: NgoService;

    beforeEach((): void =>
    {
        ngoService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll,
            fetchByCompanyId: mockFetchByCompanyId,
            fetchByLocationId: mockFetchByLocationId
        } as unknown as NgoService;
    });

    describe("create", (): void =>
    {
        it("should create a ngo successfully", async (): Promise<void> =>
        {
            const body: Partial<INgo> = {
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123"
            };
            const createdLocation: INgo = {
                id: "123",
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockCreate.mockResolvedValue(createdLocation);

            const result: INgo = await ngoService.create(body);

            expect(result).toEqual(createdLocation);
            expect(mockCreate).toHaveBeenCalledWith(body);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a ngo successfully", async (): Promise<void> =>
        {
            const body: Partial<INgo> = {
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123"
            };

            const updatedLocation: INgo = {
                id: "123",
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockUpdate.mockResolvedValue(updatedLocation);

            const result: INgo = await ngoService.update(body);

            expect(result).toEqual(updatedLocation);
            expect(mockUpdate).toHaveBeenCalledWith(body);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };
            const ngo: INgo = {
                id: "123",
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchById.mockResolvedValue(ngo);

            const result: INgo = await ngoService.fetchById(params);

            expect(result).toEqual(ngo);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchByCompanyId", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };
            const ngo: INgo = {
                id: "123",
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchByCompanyId.mockResolvedValue(ngo);

            const result: INgo[] = await ngoService.fetchByCompanyId(params);

            expect(result).toEqual(ngo);
            expect(mockFetchByCompanyId).toHaveBeenCalledWith(params);
            expect(mockFetchByCompanyId).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchByLocationId", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };
            const ngo: INgo = {
                id: "123",
                company_id: "company123",
                ngo_id: "ngo123",
                location_id: "location123",
                user_id: "user123",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchByLocationId.mockResolvedValue(ngo);

            const result: INgo[] = await ngoService.fetchByLocationId(params);

            expect(result).toEqual(ngo);
            expect(mockFetchByLocationId).toHaveBeenCalledWith(params);
            expect(mockFetchByLocationId).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all ngos" +
            " with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<INgo> = {
                data: [
                    {
                        id: "123",
                        company_id: "company123",
                        ngo_id: "ngo123",
                        location_id: "location123",
                        user_id: "user123",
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

            const result: IPaginatedResult<INgo> = await ngoService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
