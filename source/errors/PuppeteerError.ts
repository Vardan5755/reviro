import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing an Puppeteer error.
 * Extends the CustomError class.
 */
export class PuppeteerError extends CustomError
{
    /**
     * Error code for pdf generation failed.
     */
    public static PDF_GENERATION_FAILED: string = "PDF_GENERATION_FAILED";

    /**
     * Error code for save pdf failed.
     */
    public static SAVE_PDF_FAILED: string = "SAVE_PDF_FAILED";

    /**
     * Error code for unsupported format.
     */
    public static UNSUPPORTED_FILE_FORMAT: string = "UNSUPPORTED_FILE_FORMAT";
    /**
     * Constructs a new instance of the PuppeteerError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("PuppeteerError");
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
            [PuppeteerError.PDF_GENERATION_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [PuppeteerError.SAVE_PDF_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [PuppeteerError.UNSUPPORTED_FILE_FORMAT]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
