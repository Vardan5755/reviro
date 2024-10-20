import { TokenError } from "../../../errors/TokenError";

export interface JwtPayload
{
    id: string;
    email: string;
    expiresIn?: string;
    iat?: number;
    exp?: number;
}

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

export interface JWTError
{
    code: string;
    message: string;
}
