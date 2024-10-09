import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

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
        let retStatus: number = 400;

        switch (this.code)
        {
            case ValidationError.INPUT:
                retStatus = 400;
                break;
            case ValidationError.OUTPUT:
                retStatus = 400;
                break;
            default:
                logger.warn(`Unknown error status cods ${this.code}`);
        }

        return retStatus;
    }
}
