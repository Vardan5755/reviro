import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

export class LoginError extends CustomError
{
    public static LOGIN_FAILED: string = "LOGIN_FAILED";
    public static USER_BLOCKED_SOFT: string = "USER_BLOCKED_SOFT";
    public static USER_BLOCKED_HARD: string = "USER_BLOCKED_HARD";
    public static IP_BLOCKED_FOR_LOGIN: string = "IP_BLOCKED_FOR_LOGIN";

    constructor(code: string, message: string, data?: {})
    {
        super("LoginError", data);
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
    }

    private getStatus(): number
    {
        let retStatus: number = 400;

        switch (this.code)
        {
            case LoginError.LOGIN_FAILED:
                retStatus = 401;
                break;
            case LoginError.USER_BLOCKED_SOFT:
                retStatus = 403;
                break;
            case LoginError.USER_BLOCKED_HARD:
                retStatus = 403;
                break;
            case LoginError.IP_BLOCKED_FOR_LOGIN:
                retStatus = 403;
                break;
            default:
                logger.warn(`Unknown error status cods ${this.code}`);
        }

        return retStatus;
    }
}
