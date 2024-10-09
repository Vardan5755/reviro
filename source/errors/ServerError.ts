import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a server error.
 * Extends the CustomError class.
 */
export class ServerError extends CustomError
{
    /**
     * Error code for internal server errors.
     */
    public static INTERNAL: string = "INTERNAL";

    /**
     * Error code for request timeout errors.
     */
    public static REQUEST_TIMEOUT: string = "REQUEST_TIMEOUT";

    /**
     * Error code for not found errors.
     */
    public static NOT_FOUND: string = "NOT_FOUND";

    /**
     * Constructs a new instance of the ServerError class.
     * @param code - The error code.
     * @param message - The error message.
     */
    constructor(code: string, message: string)
    {
        super("ServerError");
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
            case ServerError.INTERNAL:
                retStatus = 500;
                break;
            case ServerError.NOT_FOUND:
                retStatus = 404;
                break;
            case ServerError.REQUEST_TIMEOUT:
                retStatus = 504;
                break;
            default:
                logger.warn(`Unknown error status cods ${this.code}`);
        }

        return retStatus;
    }
}
