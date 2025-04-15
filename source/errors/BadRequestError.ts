import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a bad request error.
 * Extends the CustomError class.
 */
export class BadRequestError extends CustomError
{
    /**
     * Error code for not allowed errors.
     */
    public static NOT_ALLOWED: string = "NOT_ALLOWED";

    /**
     * Error code for bad action errors.
     */
    public static BAD_ACTION: string = "BAD_ACTION";

    /**
     * Error code for invalid request errors.
     */
    public static INVALID_REQUEST: string = "INVALID_REQUEST";

    /**
     * Constructs a new instance of the BadRequestError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("BadRequestError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
        this.fields = fields;
        this.info = info;
        this.data = data;
    }

    /**
     * Gets the HTTP status code based on the error code.
     * @returns The HTTP status code.
     */
    private getStatus(): number
    {
        const statusMap: Record<string, number> = {
            [BadRequestError.NOT_ALLOWED]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [BadRequestError.BAD_ACTION]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [BadRequestError.INVALID_REQUEST]: HttpStatuses.HTTP_STATUS_BAD_REQUEST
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
