import { StripePaginationUtils } from "@utils/pagination/stripe/StripePaginationUtils";
import { StripeError } from "@errors/StripeError";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { IStripeEntity } from "@modules/payment-service/services/stripe/io/IStripe";
import { StripePaginationParams } from "@utils/pagination/stripe/io/IStripePagination";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
const logger: pino.Logger = createLogger(module);

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        error: jest.fn()
    })
}));

describe("StripePaginationUtils", (): void =>
{
    const mockFetchFunction = jest.fn();
    const params = { page: 1, limit: 10 };

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("paginate", (): void =>
    {
        it("should throw an error if page or limit is less than 1", async (): Promise<void> =>
        {
            const params = { page: 0, limit: 10 };
            await expect(StripePaginationUtils.paginate(mockFetchFunction, params, {}))
                .rejects
                .toThrow(new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Page and limit must be greater than 0"));
        });

        it("should throw an error if fetch function throws an error", async (): Promise<void> =>
        {
            mockFetchFunction.mockRejectedValueOnce(new Error("Stripe API Error"));

            await expect(StripePaginationUtils.paginate(mockFetchFunction, params, {}))
                .rejects
                .toThrow(new StripeError(StripeError.FETCH_ERROR, "Stripe API Error"));
        });

        it("should throw an error if the page does not exist", async (): Promise<void> =>
        {
            const params = { page: 2, limit: 10 };
            mockFetchFunction.mockResolvedValueOnce({
                has_more: false,
                data: []
            });

            await expect(StripePaginationUtils.paginate(mockFetchFunction, params, {}))
                .rejects
                .toThrow(new StripeError(StripeError.PAGE_NOT_FOUND, "Page 2 does not exist"));
        });

        it("should return paginated data successfully", async (): Promise<void> =>
        {
            const mockResponse = {
                has_more: false,
                data: [
                    { id: "1" },
                    { id: "2" }
                ]
            };
            mockFetchFunction.mockResolvedValue(mockResponse);

            const result: IPaginatedResult<IStripeEntity> = await StripePaginationUtils.paginate(mockFetchFunction, params, {});

            expect(result).toEqual({
                data: mockResponse.data,
                pages: {
                    current: 1,
                    hasNext: false,
                    hasPrev: false,
                    next: 1,
                    prev: 1,
                    total_pages: 1,
                    total_items: 2
                }
            });
        });

        it("should iterate over pages if there are more results", async (): Promise<void> =>
        {
            const params = { page: 2, limit: 2 };
            const mockResponseFirstPage = {
                has_more: true,
                data: [
                    { id: "1" },
                    { id: "2" }
                ]
            };
            const mockResponseSecondPage = {
                has_more: false,
                data: [
                    { id: "3" },
                    { id: "4" }
                ]
            };

            mockFetchFunction
                .mockResolvedValueOnce(mockResponseFirstPage)
                .mockResolvedValueOnce(mockResponseSecondPage);

            const result: IPaginatedResult<IStripeEntity> = await StripePaginationUtils.paginate(mockFetchFunction, params, {});

            expect(result).toEqual({
                data: mockResponseSecondPage.data,
                pages: {
                    current: 2,
                    hasNext: false,
                    hasPrev: true,
                    next: 2,
                    prev: 1,
                    total_pages: 2,
                    total_items: 4
                }
            });
        });
    });

    describe("prepareStripeFetchOptions", (): void =>
    {
        it("should throw an error if page is invalid", (): void =>
        {
            const params = { page: -1, limit: 10 };
            expect((): StripePaginationParams => StripePaginationUtils.prepareStripeFetchOptions(params))
                .toThrow(new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Invalid page parameter. Must be a positive integer."));
        });

        it("should throw an error if limit is invalid", (): void =>
        {
            const params = { page: 1, limit: -10 };
            expect((): StripePaginationParams => StripePaginationUtils.prepareStripeFetchOptions(params))
                .toThrow(new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Invalid limit parameter. Must be a positive integer."));
        });

        it("should return valid fetch options", () =>
        {
            const params = { page: 1, limit: 10, status:null };
            const result: StripePaginationParams = StripePaginationUtils.prepareStripeFetchOptions(params);
            expect(result).toEqual(params);
        });

        it("should log the error and throw a StripeError when fetchFunction fails inside the while loop", async (): Promise<void> =>
        {
            const params = { page: 2, limit: 10 };
            const mockError = new Error("Fetch function failed");

            mockFetchFunction.mockRejectedValueOnce(mockError);

            await expect(StripePaginationUtils.paginate(mockFetchFunction, params, {}))
                .rejects
                .toThrow(new StripeError(StripeError.FETCH_ERROR, mockError.message));

            expect(logger.error).toHaveBeenCalledWith(mockError);
        });

        it("should return valid fetch options with default status", (): void =>
        {
            const result: StripePaginationParams = StripePaginationUtils.prepareStripeFetchOptions(params);
            expect(result).toEqual({ page: 1, limit: 10, status: null });
        });
    });
});
