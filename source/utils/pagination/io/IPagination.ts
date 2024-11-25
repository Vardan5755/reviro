export interface PaginationParams
{
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
}

export interface IResponsePages
{
    current: number;
    hasNext: boolean;
    hasPrev: boolean;
    next: number;
    prev: number;
    total: number;
}

export interface IPaginatedResult<T>
{
    data: T[];
    pages: IResponsePages;
}

export interface FetchParams
{
    params: {};
    defaultSortBy?: string;
    searchFields?: string[];
}
