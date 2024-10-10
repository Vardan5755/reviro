import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ServiceResponse } from "../response/ServiceResponse";
import { constants as HttpStatuses } from "http2";
import { HttpError } from "../../errors/HttpError";
import pino from "pino";
import { createLogger } from "../logger/Log";
import { ICustomer } from "../../modules/customer-management-service/services/io/ICustomer";

const logger: pino.Logger = createLogger(module);

export class Jwt
{
    /**
     * Middleware to verify JWT token and protect routes
     */
    public static authenticateJWT = (req: Request, res: Response, next: NextFunction) =>
    {
        const authHeader: string = req.query.token as string;

        if (!authHeader || !authHeader.startsWith("Bearer "))
        {
            const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, "Authorization header missing or malformed");

            new ServiceResponse(res, false)
                .setStatus(HttpStatuses.HTTP_STATUS_FORBIDDEN)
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
            logger.error("JWT verification error:", error);

            const httpError: HttpError = new HttpError(HttpError.NOT_AUTHORIZED, "Invalid or expired token");

            new ServiceResponse(res, false)
                .setStatus(HttpStatuses.HTTP_STATUS_FORBIDDEN)
                .setOutcome(httpError)
                .send();
        }
    };

    /**
     * Generate a JWT token for the authenticated customer
     * @param customer The authenticated customer object
     * @returns A signed JWT token
     */
    public static generateToken = (customer: ICustomer): string =>
    {
        return jwt.sign({
            id: customer.customer_id,
            email: customer.email
        }, process.env.JWT_SECRET!, { expiresIn: "1h" });
    };
}
