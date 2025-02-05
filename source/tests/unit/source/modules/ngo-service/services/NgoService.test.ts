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

    const ngo = {
        company_id: "company123",
        ngo_id: "ngo123",
        location_id: "location123",
        user_id: "user123"
    };

    const createdNgo: INgo = {
        id: "123",
        company_id: "company123",
        ngo_id: "ngo123",
        location_id: "location123",
        user_id: "user123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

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
            mockCreate.mockResolvedValue(createdNgo);

            const result: INgo = await ngoService.create(ngo);

            expect(result).toEqual(createdNgo);
            expect(mockCreate).toHaveBeenCalledWith(ngo);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a ngo successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(createdNgo);

            const result: INgo = await ngoService.update(ngo);

            expect(result).toEqual(createdNgo);
            expect(mockUpdate).toHaveBeenCalledWith(ngo);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchById.mockResolvedValue(createdNgo);

            const result: INgo = await ngoService.fetchById(params);

            expect(result).toEqual(createdNgo);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchByCompanyId", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchByCompanyId.mockResolvedValue(createdNgo);

            const result: INgo[] = await ngoService.fetchByCompanyId(params);

            expect(result).toEqual(createdNgo);
            expect(mockFetchByCompanyId).toHaveBeenCalledWith(params);
            expect(mockFetchByCompanyId).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchByLocationId", (): void =>
    {
        it("should fetch a ngo by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchByLocationId.mockResolvedValue(createdNgo);

            const result: INgo[] = await ngoService.fetchByLocationId(params);

            expect(result).toEqual(createdNgo);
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
                    createdNgo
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
