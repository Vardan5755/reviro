import { TokenError } from "../../../../../../errors/TokenError";

/**
 * Errors that can occur during JWT verification
 */
export const JWT_ERRORS: Record<string, JWTError> = {
    TokenExpiredError: {
        code: TokenError.TOKEN_EXPIRED,
        message: "Token is expired"
    },
    JsonWebTokenError: {
        code: TokenError.TOKEN_INVALID,
        message: "Token is invalid"
    },
    NotBeforeError: {
        code: TokenError.TOKEN_INVALID,
        message: "Token is invalid"
    }
};

/**
 * The JWT error interface
 */
export interface JWTError
{
    code: string;
    message: string;
}
