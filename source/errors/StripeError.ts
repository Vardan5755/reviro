import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

export class StripeError extends CustomError
{
    /**
     * Error code for wrong pagination parameters.
     */
    public static readonly WRONG_PAGINATION_PARAM: string = "WRONG_PAGINATION_PARAMS";

    /**
     * Error code for page not found.
     */
    public static readonly PAGE_NOT_FOUND: string = "PAGE_NOT_FOUND";

    /**
     * Error code not found.
     */
    public static readonly NOT_FOUND: string = "NOT_FOUND";

    /**
     * Error code for fetch error.
     */
    public static readonly FETCH_ERROR: string = "FETCH_ERROR";

    /**
     * Error code for metadata not found.
     */
    public static readonly METADATA_NOT_FOUND: string = "METADATA_NOT_FOUND";

    /**
     * Error code for customer is not found.
     */
    public static readonly CUSTOMER_NOT_FOUND: string = "CUSTOMER_NOT_FOUND";

    /**
     * Error code for open invoices payment failed.
     */
    public static readonly OPEN_INVOICES_PAYMENT_FAILED: string = "OPEN_INVOICES_PAYMENT_FAILED";

    /**
     * Constructs a new instance of the StripeError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("StripeError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
        this.fields = fields;
        this.info = info;
        this.data = data;
    }

    /**
     * Gets the HTTP status code based on the error code.
     * @returns The HTTP status code
     */
    private getStatus(): number
    {
        const statusMap: Record<string, number> = {
            [StripeError.WRONG_PAGINATION_PARAM]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [StripeError.PAGE_NOT_FOUND]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [StripeError.NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [StripeError.FETCH_ERROR]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [StripeError.METADATA_NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [StripeError.CUSTOMER_NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [StripeError.OPEN_INVOICES_PAYMENT_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
        };

        const retStatus: number = statusMap[this.code];

        if (!retStatus)
        {
            logger.warn(`Unknown error status code ${this.code}`);

            return HttpStatuses.HTTP_STATUS_BAD_REQUEST;
        }

        return retStatus;
    }
}
