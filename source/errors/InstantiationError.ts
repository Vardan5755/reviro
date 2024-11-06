import { CustomError } from "./CustomError";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

export class InstantiationError extends CustomError
{
    /**
     * Error code for not instantiable errors.
     */
    public static NOT_INSTANTIABLE: string = "NOT_INSTANTIABLE";

    /**
     * Constructs a new instance of the InstantiationError class.
     * @param code - The error code.
     * @param message - The error message.
     */
    constructor(code: string, message: string = "")
    {
        super("InstantiationError");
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
            [InstantiationError.NOT_INSTANTIABLE]: HttpStatuses.HTTP_STATUS_CONFLICT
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
