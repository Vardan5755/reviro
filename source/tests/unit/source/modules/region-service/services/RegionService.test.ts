import {IById} from "@common/io/ICustomService";
import {IRegion} from "@modules/region-service/services/io/IRegion";
import {RegionService} from "@modules/region-service/services/RegionService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {FindOptions} from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("RegionService", (): void => {
    let ngoService: RegionService;
    let result: IRegion;

    const region = {
        iso: "iso",
        name: "name",
        currency_code: "asd",
        currency_name: "usd",
        phone: "123",
    };

    const createdRegion: IRegion = {
        id: "123",
        region_id: "location123",
        iso: "iso",
        name: "name",
        currency_code: "asd",
        currency_name: "usd",
        phone: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = {id: "123"};

    beforeEach((): void => {
        ngoService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as RegionService;
    });

    describe("create", (): void => {
        it("should create a region successfully", async (): Promise<void> => {
            mockCreate.mockResolvedValue(createdRegion);

            result = await ngoService.create(region);

            expect(result).toEqual(createdRegion);
            expect(mockCreate).toHaveBeenCalledWith(region);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void => {
        it("should update a region successfully", async (): Promise<void> => {
            mockUpdate.mockResolvedValue(createdRegion);

            result = await ngoService.update(region);

            expect(result).toEqual(createdRegion);
            expect(mockUpdate).toHaveBeenCalledWith(region);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void => {
        it("should fetch a region by id", async (): Promise<void> => {
            mockFetchById.mockResolvedValue(createdRegion);

            result = await ngoService.fetchById(params);

            expect(result).toEqual(createdRegion);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void => {
        it("should fetch all ngos" +
            " with pagination", async (): Promise<void> => {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<IRegion> = {
                data: [createdRegion],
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

            const result: IPaginatedResult<IRegion> = await ngoService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});