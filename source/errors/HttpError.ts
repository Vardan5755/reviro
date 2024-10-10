import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing an HTTP error.
 * Extends the CustomError class.
 */
export class HttpError extends CustomError
{
    /**
     * Error code for not supported HTTP methods errors.
     */
    public static NOT_SUPPORTED_METHOD: string = "NOT_SUPPORTED_METHOD";

    /**
     * Error code for not found errors.
     */
    public static NOT_FOUND: string = "NOT_FOUND";

    /**
     * Error code for not authorized errors.
     */
    public static NOT_AUTHORIZED: string = "NOT_AUTHORIZED";

    /**
     * Constructs a new instance of the HttpError class.
     * @param code - The error code.
     * @param message - The error message.
     */
    constructor(code: string, message: string = "")
    {
        super("HttpError");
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
        let retStatus: number = 400;

        switch (this.code)
        {
            case HttpError.NOT_SUPPORTED_METHOD:
                retStatus = 405;
                break;
            case HttpError.NOT_FOUND:
                retStatus = 404;
                break;
            case HttpError.NOT_AUTHORIZED:
                retStatus = 401;
                break;
            default:
                logger.warn(`Unknown error status cods ${this.code}`);
        }

        return retStatus;
    }
}
