import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a login error.
 *
 * Extends the CustomError class.
 */
export class LoginError extends CustomError
{
    /**
     * Error code for failed login errors.
     */
    public static LOGIN_FAILED: string = "LOGIN_FAILED";

    /**
     * Error code for soft blocked user errors.
     */
    public static USER_BLOCKED_SOFT: string = "USER_BLOCKED_SOFT";

    /**
     * Error code for hard blocked user errors.
     */
    public static USER_BLOCKED_HARD: string = "USER_BLOCKED_HARD";

    /**
     * Error code for IP blocked for login errors.
     */
    public static IP_BLOCKED_FOR_LOGIN: string = "IP_BLOCKED_FOR_LOGIN";

    /**
     * Constructs a new instance of the LoginError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("LoginError");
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
            [LoginError.LOGIN_FAILED]: HttpStatuses.HTTP_STATUS_UNAUTHORIZED,
            [LoginError.USER_BLOCKED_SOFT]: HttpStatuses.HTTP_STATUS_FORBIDDEN,
            [LoginError.USER_BLOCKED_HARD]: HttpStatuses.HTTP_STATUS_FORBIDDEN,
            [LoginError.IP_BLOCKED_FOR_LOGIN]: HttpStatuses.HTTP_STATUS_FORBIDDEN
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
