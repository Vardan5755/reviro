import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ServiceResponse } from "../response/ServiceResponse";
import { constants as HttpStatuses } from "http2";
import { HttpError } from "../../errors/HttpError";
import pino from "pino";
import { createLogger } from "../logger/Log";
import { JWT_ERRORS, JWTError, JwtPayload } from "./io/JwtPayload";
import { TokenError } from "../../errors/TokenError";

const logger: pino.Logger = createLogger(module);

export class JWT
{
    /**
     * Middleware to verify JWT token and protect routes
     */
    public static authenticateJWT = (req: Request, res: Response, next: NextFunction) =>
    {
        const authHeader: string = (req.header("authorization") || req.query.token as string);

        if (!authHeader || !authHeader.startsWith("Bearer "))
        {
            const httpError: HttpError = new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed");

            new ServiceResponse(res, false)
                .setStatus(HttpStatuses.HTTP_STATUS_UNAUTHORIZED)
                .setOutcome(httpError)
                .send();

            return;
        }

        const token: string = authHeader.split(" ")[1];

        try
        {
            req.user = jwt.verify(token, process.env.JWT_SECRET!);
            next();
        }
        catch (error)
        {
            const jwtError: JWTError = JWT_ERRORS[error.name];
            const errMessage: string = `JWT verification error:  ${error.name}: ${jwtError.message}`;

            logger.error(errMessage, error);

            const httpError: TokenError = new TokenError(jwtError.code, errMessage);

            new ServiceResponse(res, false)
                .setStatus(HttpStatuses.HTTP_STATUS_UNAUTHORIZED)
                .setOutcome(httpError)
                .send();
        }
    };

    /**
     * Generate a JWT token for the authentication
     * @returns A signed JWT token
     * @param payload
     */
    public static generateJWT = (payload: JwtPayload): string =>
    {
        return jwt.sign({
            id: payload.id,
            email: payload.email
        }, process.env.JWT_SECRET!, { expiresIn: payload.expiresIn || "1h" });
    };
}
