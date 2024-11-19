import { AuthorizationError } from "@errors/AuthorizationError";
import { HttpError } from "@errors/HttpError";
import { ServerError } from "@errors/ServerError";
import {
    Authorize
} from "@modules/authentication-management-service/authorization/authorize/Authorize";
import {
    IVerifiedRequest,
    LoggedInUser
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";
import {
    IAuthJwtData
} from "@modules/authentication-management-service/authorization/verify/jwt/io/IJwt";
import {
    JWT
} from "@modules/authentication-management-service/authorization/verify/jwt/JWT";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import { CustomRequest } from "@utils/http/CustomRequest";
import { IAuthorizedData } from "@utils/http/io/IAuthorizedData";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Authorizes the user based on the provided permissions.
 *
 * @param needAny - The permissions that the user can have.
 * @returns A middleware function that authorizes the user.
 */
export function authorize(...needAny: string[]): (req: Request, res: Response, next: NextFunction) => void;

/**
 * Authorizes the user based on the provided permissions.
 *
 * @param needAll - The permissions that the user needs to have.
 * @param needAny - The permissions that the user can have.
 * @returns A middleware function that authorizes the user.
 */
export function authorize(needAll: string[], ...needAny: string[]): (req: Request, res: Response, next: NextFunction) => void;

/**
 * Authorizes the user based on the provided permissions.
 *
 * @param needAllOrFirst - It can either be an array (if both needAll and needAny are provided) or a string (if only needAny is provided).
 * @param needAny - The permissions that the user can have.
 * @returns A middleware function that authorizes the user.
 */
export function authorize(needAllOrFirst: string | string[], ...needAny: string[]): (req: Request, res: Response, next: NextFunction) => void
{
    let needAll: string[] = [];

    if (Array.isArray(needAllOrFirst))
    {
        needAll = needAllOrFirst;
    }
    else
    {
        needAny = [
            needAllOrFirst,
            ...needAny
        ];
    }

    if (!needAll.length && !needAny.length)
    {
        throw new AuthorizationError(AuthorizationError.AUTHORIZATION_FAILED, "Can not request authorization status with empty access levels");
    }

    return async (req: Request, res: Response, next: NextFunction) =>
    {
        const user: LoggedInUser = (<IVerifiedRequest>req).service_data.verified_user;

        if (!user)
        {
            const errMessage: string = "Error while checking permissions: Cannot get user permissions.";

            logger.error(errMessage);
            next(new ServerError(ServerError.INTERNAL, errMessage));

            return;
        }

        try
        {
            const authorizeData: IAuthorizedData = Authorize.authorize({
                needAny,
                needAll
            }, user);

            const authorizedRequest: CustomRequest = <CustomRequest>req;
            authorizedRequest.authorize_data = authorizeData;
            next();
        }
        catch (error)
        {
            next(error);
        }
    };
}

/**
 * Middleware to authenticate JWT token and protect routes
 */
export function verifyJwtToken(ignoreExpire: boolean = false): (req: Request, res: Response, next: NextFunction) => void
{
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> =>
    {
        logger.info("token  ------>  ", req.cookies?.access_token || req.headers.authorization);
        const authHeader: string = req.cookies?.access_token || req.headers.authorization;

        if (!authHeader || !authHeader.startsWith(AuthConstants.BEARER_PREFIX))
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed"));
        }

        const token: string = authHeader.split(AuthConstants.EMPTY_SPACE)[1];

        try
        {
            const autData: IAuthJwtData = await JWT.verifyJwt(token, ignoreExpire);

            const validRequest: IVerifiedRequest = <IVerifiedRequest>req;
            validRequest.service_data = validRequest.service_data || {};
            validRequest.service_data.verified_user = autData.user;
            validRequest.service_data.jwtPayload = autData.payload;

            next();
        }
        catch (error)
        {
            next(error);
        }
    };
}
