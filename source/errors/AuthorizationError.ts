import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

export class AuthorizationError extends CustomError
{
    /**
     * Error code for failed authorisation errors.
     */
    public static AUTHORIZATION_FAILED: string = "AUTHORIZATION_FAILED";

    /**
     * Error code for needing permission errors.
     */
    public static NEED_PERMISSION: string = "NEED_PERMISSION";

    /**
     * Error code for needing self permission errors.
     */
    public static NEED_SELF_PERMISSION: string = "NEED_SELF_PERMISSION";

    /**
     * Constructs a new instance of the AuthorizationError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("AuthorizationError");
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
            [AuthorizationError.AUTHORIZATION_FAILED]: HttpStatuses.HTTP_STATUS_UNAUTHORIZED,
            [AuthorizationError.NEED_SELF_PERMISSION]: HttpStatuses.HTTP_STATUS_FORBIDDEN,
            [AuthorizationError.NEED_PERMISSION]: HttpStatuses.HTTP_STATUS_FORBIDDEN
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
