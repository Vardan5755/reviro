import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a MessageBroker error.
 * Extends the CustomError class.
 */
export class MessageBrokerError extends CustomError
{
    /**
     * Error code for publishing to exchange failed.
     */
    public static PUBLISH_TO_EXCHANGE_FAILED: string = "PUBLISH_TO_EXCHANGE_FAILED";

    /**
     * Error code for publishing to queue failed.
     */
    public static PUBLISH_TO_QUEUE_FAILED: string = "PUBLISH_TO_QUEUE_FAILED";

    /**
     * Constructs a new instance of the MessageBrokerError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("MessageBrokerError");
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
            [MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [MessageBrokerError.PUBLISH_TO_QUEUE_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
