import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing an EmailProviderError.
 *
 * Extends the CustomError class.
 */
export class EmailProviderError extends CustomError
{
    /**
     * Error code for not supported provider errors.
     */
    public static NOT_SUPPORTED_PROVIDER: string = "NOT_SUPPORTED_PROVIDER";

    /**
     * Error code for all providers failed errors.
     */
    public static ALL_PROVIDERS_FAILED: string = "ALL_PROVIDERS_FAILED";

    /**
     * Error code for failed to send email errors.
     */
    public static FAILED_TO_SEND_EMAIL: string = "FAILED_TO_SEND_EMAIL";

    /**
     * Constructs a new instance of the EmailProviderError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("EmailProviderError");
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
            [EmailProviderError.NOT_SUPPORTED_PROVIDER]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [EmailProviderError.ALL_PROVIDERS_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [EmailProviderError.FAILED_TO_SEND_EMAIL]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
