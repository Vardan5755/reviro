import { StripeError } from "@errors/StripeError";
import { ValidationError } from "@errors/ValidationError";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";
import { createLogger } from "@utils/logger/Log";
import {
    IPaginatedResult,
    PaginationParams
} from "@utils/pagination/app/io/IPagination";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import {
    StripePaginationParams
} from "@utils/pagination/stripe/io/IStripePagination";
import { ValidationResult } from "joi";
import pino from "pino";
import Stripe from "stripe";

const logger: pino.Logger = createLogger(module);

export class StripePaginationUtils
{
    /**
     * Fetch paginated data from Stripe API.
     *
     * @param fetchFunction - Stripe API function to fetch data (e.g., stripe.invoices.list)
     * @param params - Pagination parameters (page and limit)
     * @param options - Additional options for the Stripe API
     * @returns {Promise<IPaginatedResult<R extends IStripeEntity>>}
     */
    static async paginate<R extends IStripeEntity>(
        fetchFunction: (params: Stripe.PaginationParams) => Promise<Stripe.ApiList<R>>,
        params: PaginationParams,
        options: Record<string, unknown> = {}
    ): Promise<IPaginatedResult<R>>
    {
        const { page = 1, limit = 10 } = params;

        if (page < 1 || limit < 1)
        {
            const errMessage: string = "Page and limit must be greater than 0";
            logger.error(errMessage);
            throw new StripeError(StripeError.WRONG_PAGINATION_PARAM, errMessage);
        }

        let startingAfter: string | undefined = undefined;
        let totalItems: number = 0;
        let currentPage: number = 1;

        while (currentPage < page)
        {
            const response: Stripe.ApiList<R> = await fetchFunction({
                limit,
                starting_after: startingAfter,
                ...options
            });

            if (!response.has_more)
            {
                const errMessage: string = `Page ${page} does not exist`;
                logger.error(errMessage);
                throw new StripeError(StripeError.PAGE_NOT_FOUND, errMessage);
            }

            startingAfter = response.data[response.data.length - 1]?.id;
            currentPage++;
            totalItems += response.data.length;
        }

        const response: Stripe.ApiList<R> = await fetchFunction({
            limit,
            starting_after: startingAfter,
            ...options
        });

        const totalPages: number = Math.ceil((totalItems + response.data.length) / limit);

        const hasNext: boolean = response.has_more;
        const hasPrev: boolean = page > 1;

        return {
            data: response.data,
            pages: {
                current: page,
                hasNext,
                hasPrev,
                next: hasNext ? page + 1 : page,
                prev: hasPrev ? page - 1 : page,
                total_pages: totalPages,
                total_items: totalItems + response.data.length
            }
        };
    }

    /**
     * Prepare Stripe fetch options for paginated data.
     *
     * @param params - Stripe fetch parameters
     * @returns {StripePaginationParams}
     */
    public static prepareStripeFetchOptions: (params: StripePaginationParams) => StripePaginationParams = (params: StripePaginationParams): StripePaginationParams =>
    {
        const validation: ValidationResult = PaginationValidator.validatePaginationInput(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { validPage = 1, validLimit = 10 } = validation.value;

        const page: number = parseInt(validPage, 10);
        const limit: number = parseInt(validLimit, 10);

        if (isNaN(page) || page < 1)
        {
            throw new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Invalid page parameter. Must be a positive integer.");
        }

        if (isNaN(limit) || limit < 1)
        {
            throw new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Invalid limit parameter. Must be a positive integer.");
        }

        return {
            page,
            limit
        };
    };
}
