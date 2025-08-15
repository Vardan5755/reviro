import { ValidationError } from "@errors/ValidationError";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { IFetchParams, IPaginatedResult, IPaginationParams } from "@utils/pagination/app/io/IPagination";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { ValidationResult } from "joi";
import { FindAndCountOptions, ModelStatic, Op, WhereOptions } from "sequelize";
import { Model } from "sequelize-typescript";

/**
 * Utility class for handling pagination.
 */
export class PaginationUtils
{
    /**
     * Singleton instance of RedisCacheUtils.
     */
    private static readonly cacheUtils: RedisCacheUtils = RedisCacheUtils.getInstance();

    /**
     * Paginates a model based on the provided parameters.
     *
     * @param model - The model to paginate.
     * @param params - The pagination parameters.
     * @param options - Additional options for the query.
     * @returns A promise that resolves to a paginated result.
     */
    public static paginate: <T extends Model, R>(
        model: ModelStatic<T>,
        params: IPaginationParams,
        options?: Omit<FindAndCountOptions, "limit" | "offset" | "order">
    ) => Promise<IPaginatedResult<R>> = async <T extends Model, R>(
            model: ModelStatic<T>,
            params: IPaginationParams,
            options: Omit<FindAndCountOptions, "limit" | "offset" | "order"> = {}
        ): Promise<IPaginatedResult<R>> =>
        {
            const {
                page = 1,
                limit = 10,
                sortBy = "id",
                sortOrder = "ASC",
                fromCache = true
            } = params;

            const hashedCacheKey: string = this.cacheUtils.hashCacheKey(this.generateCacheKey(page, limit, sortBy, sortOrder, options), `${model.name.toLowerCase()}_cache`);

            if (fromCache)
            {
                const cachedData: IPaginatedResult<R> = await this.cacheUtils.get<IPaginatedResult<R>>(hashedCacheKey);

                if (cachedData)
                {
                    return cachedData;
                }
            }

            const validPage: number = Math.max(1, page);
            const validLimit: number = Math.min(Math.max(1, limit), 500);
            const offset: number = (validPage - 1) * validLimit;

            const { rows, count } = await model.findAndCountAll({
                ...options,
                limit: validLimit,
                offset,
                order: [
                    [
                        sortBy,
                        sortOrder
                    ]
                ],
                distinct: true
            });

            const totalPages: number = Math.ceil(count / validLimit);
            const hasNext: boolean = validPage < totalPages;
            const hasPrev: boolean = validPage > 1;

            const plainRows: R[] = [];

            for (const row of rows)
            {
                plainRows.push(row.toJSON<R>());
            }

            const paginateResult: IPaginatedResult<R> = {
                data: plainRows,
                pages: {
                    current: validPage,
                    hasNext,
                    hasPrev,
                    next: hasNext ? validPage + 1 : validPage,
                    prev: hasPrev ? validPage - 1 : validPage,
                    total_pages: totalPages,
                    total_items: count
                }
            };

            await this.cacheUtils.put(hashedCacheKey, paginateResult);

            return paginateResult;
        };

    /**
     * Prepares fetch options for a paginated fetch.
     *
     * @param params - The fetch parameters.
     * @param defaultSortBy - The default field to sort by.
     * @param searchFields - The fields to search by.
     * @returns The pagination parameters and filters.
     */
    public static prepareFetchOptions = ({
        params,
        defaultSortBy = "id",
        searchFields = []
    }: IFetchParams): {
        paginationParams: IPaginationParams;
        filters: WhereOptions;
    } =>
    {
        const validation: ValidationResult = PaginationValidator.validatePaginationInput(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const paginationParams: IPaginationParams = {
            page: parseInt(validation.value.page, 10),
            limit: parseInt(validation.value.limit, 10),
            sortBy: validation.value.sortBy || defaultSortBy,
            fromCache: validation.value.fromCache,
            sortOrder: validation.value.sortOrder
        };

        const filters: WhereOptions = validation.value.filters ? JSON.parse(validation.value.filters) : {};
        const searchValue: string = validation.value.search_value || "";

        if (searchValue && searchFields.length > 0)
        {
            filters[Op.or] = searchFields.map((field) => ({
                [field]: { [Op.iLike]: `%${searchValue}%` }
            }));
        }

        return { paginationParams, filters };
    };

    /**
     * Fetches all pages of data from a paginated endpoint.
     *
     * @param fetchMethod - The method to fetch data from.
     * @param limit - The number of items to fetch per page.
     * @param fromCache - Whether to fetch from cache.
     * @returns A promise that resolves to an array of all data.
     */
    public static fetchAllPages: <T>(fetchMethod: (params: IPaginationParams) => Promise<IPaginatedResult<T>>, limit?: number) => Promise<T[]> = async <T>(
        fetchMethod: (params: IPaginationParams) => Promise<IPaginatedResult<T>>,
        limit: number = 100,
        fromCache: boolean = false
    ): Promise<T[]> =>
    {
        const allData: T[] = [];
        let currentPage: number = 1;
        let hasNext: boolean = true;

        while (hasNext)
        {
            const result: IPaginatedResult<T> = await fetchMethod({
                page: currentPage,
                limit,
                fromCache
            });
            allData.push(...result.data);
            hasNext = result.pages.hasNext;
            currentPage = result.pages.next;
        }

        return allData;
    };

    /**
     * @template T - The type of the items being fetched.
     * @param fetchMethod - A function that fetches a page of data based on pagination parameters.
     * @param limit - The number of items per page (default is 100).
     * @param fromCache - Whether to fetch data from cache or not (default is true).
     * @param cachePrefix - The prefix used for the cache key (default is `"default_cache"`).
     * @returns A promise that resolves to an array containing all data items from all pages.
     * @throws Error if the first page result is invalid or missing pagination information.
     */

    public static fetchAllPagesParallel: <T>(
        fetchMethod: (params: IPaginationParams) => Promise<IPaginatedResult<T>>,
        limit?: number,
        fromCache?: boolean,
        cachePrefix?: string
    ) => Promise<T[]> = async <T>(
        fetchMethod: (params: IPaginationParams) => Promise<IPaginatedResult<T>>,
        limit: number = 100,
        fromCache: boolean = true,
        cachePrefix: string = "default_cache"
    ): Promise<T[]> => {

        const redisUtils: RedisCacheUtils = RedisCacheUtils.getInstance();
        const allData: T[] = [];

        const firstPageKey: string = redisUtils.hashCacheKey(`page=1:limit=${limit}`, cachePrefix);

        let firstPageResult: IPaginatedResult<T> | null = null;

        if (fromCache)
        {
            firstPageResult = await redisUtils.get<IPaginatedResult<T>>(firstPageKey);

            if (firstPageResult)
            {
                allData.push(...firstPageResult.data);
            }
        }

        if (!firstPageResult)
        {
            firstPageResult = await fetchMethod({ page: 1, limit, fromCache });

            if (!firstPageResult || !firstPageResult.data || !firstPageResult.pages)
            {
                throw new Error("Invalid first page result: missing data or pagination info");
            }

            allData.push(...firstPageResult.data);

            if (fromCache)
            {
                await redisUtils.put(firstPageKey, firstPageResult, 600);
            }
        }

        const totalPages: number = firstPageResult.pages.total_pages;
        if (!totalPages || totalPages <= 1)
        {
            return allData;
        }

        const promises: Promise<void>[] = [];

        for (let page = 2; page <= totalPages; page++)
        {
            const pageKey: string = redisUtils.hashCacheKey(`page=${page}:limit=${limit}`, cachePrefix);

            promises.push((async () =>
            {
                if (fromCache) {
                    const cached: IPaginatedResult<T> = await redisUtils.get<IPaginatedResult<T>>(pageKey);
                    if (cached) {
                        allData.push(...cached.data);
                        return;
                    }
                }

                const result: IPaginatedResult<T> = await fetchMethod({ page, limit, fromCache });

                if (result?.data)
                {
                    allData.push(...result.data);
                }

                if (fromCache)
                {
                    await redisUtils.put(pageKey, result);
                }
            })());
        }

        await Promise.all(promises);

        return allData;
    };


    /**
     * Generates a unique cache key for a paginated and sorted data request.
     *
     * @param page - The current page number.
     * @param limit - The number of items per page.
     * @param sortBy - The field used for sorting.
     * @param sortOrder - The order of sorting (e.g., 'asc' or 'desc').
     * @param options - Additional options for the query.
     * @returns A string representing the generated cache key.
     */

    private static generateCacheKey(page: number, limit: number, sortBy: string, sortOrder: string, options?: Omit<FindAndCountOptions, "limit" | "offset" | "order">): string
    {
        return `items:page=${page}:limit=${limit}:sortBy=${sortBy}:sortOrder=${sortOrder}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`;
    }
}

