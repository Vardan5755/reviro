import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a Handlebars error.
 * Extends the CustomError class.
 */
export class HandlebarsError extends CustomError
{
    /**
     * Error code for rendering errors.
     */
    public static RENDERING_ERROR: string = "RENDERING_ERROR";

    /**
     * Constructs a new instance of the HandlebarsError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("HandlebarsError");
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
            [HandlebarsError.RENDERING_ERROR]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
        };

        const status: number = statusMap[this.code];

        if (!status)
        {
            logger.warn(`Unknown error status code ${this.code}`);

            return HttpStatuses.HTTP_STATUS_BAD_REQUEST;
        }

        return status;
    }
}
