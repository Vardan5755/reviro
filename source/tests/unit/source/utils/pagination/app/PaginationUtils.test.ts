import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {ValidationError} from "@errors/ValidationError";
import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";
import {PaginationValidator} from "@utils/pagination/app/validator/PaginationValidator";
import {Model} from "sequelize-typescript";
import {GroupedCountResultItem, ModelStatic, Op} from "sequelize";

jest.mock("@utils/pagination/app/validator/PaginationValidator");

jest.mock("@utils/cache/RedisCacheUtils", () => {
    return {
        RedisCacheUtils: {
            getInstance: jest.fn().mockReturnValue({
                get: jest.fn(),
                hashCacheKey: jest.fn(),
                put: jest.fn(),
                serializeCacheKeyOptions: jest.fn()
            })
        }
    };
});

describe("PaginationUtils", (): void => {
    const mockModel = {
        name: "TestModel",
        count: jest.fn(),
        findAndCountAll: jest.fn()
    } as unknown as jest.Mocked<ModelStatic<Model>>;

    describe("paginate", (): void => {

        it("should paginate using Sequelize and save result in cache", async (): Promise<void> => {
            const toJSON = jest.fn(() => ({id: 1}));

            const modelInstance = {
                toJSON
            } as unknown as Model;

            (RedisCacheUtils.getInstance().get as jest.Mock).mockResolvedValue(undefined)

            const dbResult = {
                rows: [modelInstance],
                count: 15
            };

            mockModel.findAndCountAll.mockResolvedValueOnce(dbResult as any);

            await PaginationUtils.paginate(mockModel, {
                page: 1,
                limit: 10,
                sortBy: "id",
                sortOrder: "ASC",
                fromCache: false
            });

            expect(toJSON).toHaveBeenCalled();

            jest.clearAllMocks()
        });

        it("should return paginated results from cache if available", async (): Promise<void> => {
            mockModel.findAndCountAll.mockResolvedValueOnce({
                rows: [],
                count: [{count: 0}] as GroupedCountResultItem[]
            });

            (RedisCacheUtils.getInstance().get as jest.Mock).mockResolvedValue({
                rows: [],
                count: [{count: 0}] as GroupedCountResultItem[]
            })

            await PaginationUtils.paginate(mockModel, {
                page: 1,
                limit: 10,
                sortBy: "id",
                sortOrder: "ASC",
                fromCache: true
            });

            expect(RedisCacheUtils.getInstance().get).toHaveBeenCalled();
            expect(mockModel.findAndCountAll).not.toHaveBeenCalled();
        });

        it("should paginate using Sequelize and save result in cache", async (): Promise<void> => {
            const mockRows = [
                {
                    id: 1,
                    toJSON: (): { id: number } => ({id: 1})
                }
            ];

            const modelInstance = {
                ...mockRows[0],
                _attributes: {id: 1},
                dataValues: {id: 1},
                isNewRecord: false,
                save: jest.fn(),
                toJSON: jest.fn((): { id: number } => ({id: 1}))
            } as unknown as Model;

            const dbResult = {
                rows: [modelInstance],
                count: [{count: 15, name: "group1"}]
            };
            mockModel.findAndCountAll.mockResolvedValueOnce(dbResult);

            await PaginationUtils.paginate(mockModel, {
                page: 1,
                limit: 10,
                sortBy: "id",
                sortOrder: "ASC",
                fromCache: false
            });

            expect(mockModel.findAndCountAll).toHaveBeenCalled();
            expect(RedisCacheUtils.getInstance().put).toHaveBeenCalled();
        });
    });

    describe("prepareFetchOptions", (): void => {
        it("should throw ValidationError if input validation fails", (): void => {
            (PaginationValidator.validatePaginationInput as jest.Mock).mockReturnValue({
                error: {message: "Validation error"}
            });

            expect(() =>
                PaginationUtils.prepareFetchOptions({
                    params: {page: "invalid"}
                })
            ).toThrow(ValidationError);
        });

        it("should return pagination parameters and filters", (): void => {
            (PaginationValidator.validatePaginationInput as jest.Mock).mockReturnValue({
                value: {
                    page: "1",
                    limit: "10",
                    sortBy: "name",
                    filters: "{\"status\": \"active\"}",
                    search_value: "test"
                }
            });

            const result = PaginationUtils.prepareFetchOptions({
                params: {page: "1"},
                defaultSortBy: "id",
                searchFields: [
                    "name",
                    "description"
                ]
            });

            expect(result.paginationParams).toEqual({
                page: 1,
                limit: 10,
                sortBy: "name",
                sortOrder: undefined,
                fromCache: undefined
            });
            expect(result.filters).toEqual({
                status: "active",
                [Op.or]: [
                    {name: {[Op.iLike]: "%test%"}},
                    {description: {[Op.iLike]: "%test%"}}
                ]
            });
        });
    });

    describe("fetchAllPages", (): void => {
        it("should fetch all pages of data", async (): Promise<void> => {
            const fetchMethod = jest.fn()
                .mockResolvedValueOnce({
                    data: [
                        1,
                        2
                    ],
                    pages: {hasNext: true, next: 2}
                })
                .mockResolvedValueOnce({
                    data: [3],
                    pages: {hasNext: false, next: 2}
                });

            const result: unknown[] = await PaginationUtils.fetchAllPages(fetchMethod, 2);

            expect(fetchMethod).toHaveBeenCalledTimes(2);
            expect(result).toEqual([
                1,
                2,
                3
            ]);
        });
    });
});
