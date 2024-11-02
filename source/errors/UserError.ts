import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";
import { constants as HttpStatuses } from "http2";

const logger: pino.Logger = createLogger(module);

export class UserError extends CustomError
{
    /**
     * Error code for user not found errors.
     */
    public static USER_NOT_FOUND: string = "USER_NOT_FOUND";

    /**
     * Error code for user not blocked errors.
     */
    public static USER_NOT_BLOCKED: string = "USER_NOT_BLOCKED";

    /**
     * Error code for user referral not found errors.
     */
    public static USER_REFERRAL_NOT_FOUND: string = "USER_REFERRAL_NOT_FOUND";

    /**
     * Constructs a new instance of the UserError class.
     * @param code - The error code.
     * @param message - The error message.
     */
    constructor(code: string, message: string)
    {
        super("UserError");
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
        const statusMap: { [key: string]: number } = {
            [UserError.USER_NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [UserError.USER_REFERRAL_NOT_FOUND]: HttpStatuses.HTTP_STATUS_NOT_FOUND,
            [UserError.USER_NOT_BLOCKED]: HttpStatuses.HTTP_STATUS_BAD_REQUEST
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
