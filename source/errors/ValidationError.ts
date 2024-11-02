import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";
import { constants as HttpStatuses } from "http2";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a validation error.
 * Extends the CustomError class.
 */
export class ValidationError extends CustomError
{
    /**
     * Error code for input data validation.
     */
    public static INPUT: string = "INPUT";

    /**
     * Error code for output data validation
     */
    public static OUTPUT: string = "OUTPUT";

    /**
     * Constructs a new instance of the ValidationError class.
     * @param code - The error code.
     * @param message - The error message.
     */
    constructor(code: string, message: string)
    {
        super("ValidationError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
    }

    /**
     * Gets the HTTP status code based on the error code.
     * @returns The HTTP status code.
     */
    private getStatus(): number
    {
        const statusMap: Record<string, number> = {
            [ValidationError.INPUT]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [ValidationError.OUTPUT]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
