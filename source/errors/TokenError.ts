import { CustomError } from "./CustomError";
import pino from "pino";
import { createLogger } from "../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

export class TokenError extends CustomError
{
    public static TOKEN_NOT_FOUND: string = "TOKEN_NOT_FOUND";
    public static TOKEN_NOT_PROVIDED: string = "TOKEN_NOT_PROVIDED";
    public static TOKEN_INVALID: string = "TOKEN_INVALID";
    public static TOKEN_EXPIRED: string = "TOKEN_EXPIRED";
    public static TOKEN_WRONG_AUTH_ID: string = "TOKEN_WRONG_AUTH_ID";
    public static TOKEN_NOT_UPDATEABLE: string = "TOKEN_NOT_UPDATEABLE";

    constructor(code: string, message: string)
    {
        super("TokenError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
    }

    private getStatus(): number
    {
        let retStatus: number = 400;

        switch (this.code)
        {
            case TokenError.TOKEN_NOT_FOUND:
                retStatus = 404;
                break;
            case TokenError.TOKEN_NOT_PROVIDED:
                retStatus = 401;
                break;
            case TokenError.TOKEN_INVALID:
                retStatus = 401;
                break;
            case TokenError.TOKEN_EXPIRED:
                retStatus = 401;
                break;
            case TokenError.TOKEN_WRONG_AUTH_ID:
                retStatus = 400;
                break;
            case TokenError.TOKEN_NOT_UPDATEABLE:
                retStatus = 400;
                break;
            default:
                logger.warn(`Unknown error status cods ${this.code}`);
        }

        return retStatus;
    }
}
