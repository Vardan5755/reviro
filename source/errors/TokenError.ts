import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

export class TokenError extends CustomError
{
    /**
     * Error code for token not found errors.
     */
    public static TOKEN_NOT_FOUND: string = "TOKEN_NOT_FOUND";

    /**
     * Error code for token not provided errors.
     */
    public static TOKEN_NOT_PROVIDED: string = "TOKEN_NOT_PROVIDED";

    /**
     * Error code for invalid token errors.
     */
    public static TOKEN_INVALID: string = "TOKEN_INVALID";

    /**
     * Error code for expired token errors.
     */
    public static TOKEN_EXPIRED: string = "TOKEN_EXPIRED";

    /**
     * Error code for wrong auth ID errors.
     */
    public static TOKEN_WRONG_AUTH_ID: string = "TOKEN_WRONG_AUTH_ID";

    /**
     * Error code for token not updatable errors.
     */
    public static TOKEN_NOT_UPDATABLE: string = "TOKEN_NOT_UPDATABLE";

    /**
     * Error code for token generation failed errors.
     */
    public static TOKEN_GENERATION_FAILED: string = "TOKEN_GENERATION_FAILED";

    /**
     * Error code for token decode failed errors.
     */
    public static TOKEN_DECODE_FAILED: string = "TOKEN_DECODE_FAILED";

    /**
     * Constructs a new instance of the TokenError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("TokenError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
        this.fields = fields;
        this.info = info;
        this.data = data;
    }

    /**
     * Gets the HTTP status code based on the error code.
     * @returns The HTTP status code
     */
    private getStatus(): number
    {
        const statusMap: Record<string, number> = {
            [TokenError.TOKEN_NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [TokenError.TOKEN_NOT_PROVIDED]: HttpStatuses.HTTP_STATUS_UNAUTHORIZED,
            [TokenError.TOKEN_INVALID]: HttpStatuses.HTTP_STATUS_UNAUTHORIZED,
            [TokenError.TOKEN_EXPIRED]: HttpStatuses.HTTP_STATUS_UNAUTHORIZED,
            [TokenError.TOKEN_WRONG_AUTH_ID]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [TokenError.TOKEN_NOT_UPDATABLE]: HttpStatuses.HTTP_STATUS_BAD_REQUEST,
            [TokenError.TOKEN_DECODE_FAILED]: HttpStatuses.HTTP_STATUS_BAD_REQUEST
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
