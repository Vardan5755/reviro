import { AuthorizationError } from "@errors/AuthorizationError";
import { HttpError } from "@errors/HttpError";
import { ServerError } from "@errors/ServerError";
import { AuthorizationService } from "@modules/auth-service/authorization/authorize/AuthorizationService";
import { IUserProfile, IVerifiedRequest } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { IAuthJwtData } from "@modules/auth-service/authorization/verify/jwt/io/IJwt";
import { AuthConstants } from "@modules/auth-service/controllers/io/AuthConstants";
import { CustomRequest } from "@utils/http/CustomRequest";
import { IAuthorizedData } from "@utils/http/io/IAuthorizedData";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";
import { HashUtils } from "@utils/hash/HashUtils";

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

    return async (req: Request, _res: Response, next: NextFunction) =>
    {
        const user: IUserProfile = (<IVerifiedRequest>req).service_data.verified_user;

        if (!user)
        {
            const errMessage: string = "Error while checking permissions: Cannot get user permissions.";

            logger.error(errMessage);
            next(new ServerError(ServerError.INTERNAL, errMessage));

            return;
        }

        try
        {
            const authorizeData: IAuthorizedData = AuthorizationService.authorize({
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
        const authHeader: string = req.headers.authorization || req.cookies?.access_token;

        if (!authHeader || !authHeader.startsWith(AuthConstants.BEARER_PREFIX))
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed"));

            return;
        }

        const token: string = authHeader.split(AuthConstants.EMPTY_SPACE)[1];

        try
        {
            const authData: IAuthJwtData = await AuthenticationService.verifyJwt(token, ignoreExpire);

            const validRequest: IVerifiedRequest = <IVerifiedRequest>req;
            validRequest.service_data = validRequest.service_data || {};
            validRequest.service_data.verified_user = authData.user;
            validRequest.service_data.jwtPayload = authData.payload;

            next();
        }
        catch (error)
        {
            next(error);
        }
    };
}

/**
 * Middleware to authenticate JWT token and check if it is the first attempt
 */
export function verifyIfFirstAttempt(): (req: Request, res: Response, next: NextFunction) => void
{
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> =>
    {
        const authHeader: string = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith(AuthConstants.BEARER_PREFIX))
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed"));

            return;
        }

        const token: string = authHeader.split(AuthConstants.EMPTY_SPACE)[1];

        try
        {
            const authData: Partial<IAuthJwtData> = await AuthenticationService.verifyIsFirstAttempt(token);

            if (!Object.keys(authData).length)
            {
                next(new HttpError(HttpError.NOT_FIRST_ATTEMPT, "Token has already been used or password has been changed."));

                return;
            }

            const validRequest: IVerifiedRequest = <IVerifiedRequest>req;
            validRequest.service_data = validRequest.service_data || {};
            validRequest.service_data.verified_user = authData.user;
            validRequest.service_data.jwtPayload = authData.payload;

            next();
        }
        catch (error)
        {
            next(error);
        }
    };
}

/**
 * Middleware to authenticate API key
 *
 * @param apiKey - The API key to authenticate
 * @param header - The header to check for the API key
 */
export function authenticateApiKey(apiKey: string, header: string): (req: Request, res: Response, next: NextFunction) => void
{
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> =>
    {
        const receivedApiKey: string = req.headers[header] as string;

        if (!apiKey || apiKey !== receivedApiKey)
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized"));

            return;
        }

        next();
    };
}

/**
 * Middleware to authenticate public API key
 *
 * @param apiKey - The API key to authenticate
 * @param header - The header to check for the API key
 */
export function authenticatePublicApiKey(apiKey: string, header: string): (req: Request, res: Response, next: NextFunction) => void
{
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> =>
    {
        const receivedApiKey: string = req.headers[header] as string;

        if (!apiKey || !receivedApiKey)
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized"));

            return;
        }

        const generateHash: string = HashUtils.generateHash(apiKey);

        if (generateHash !== receivedApiKey)
        {
            next(new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized"));

            return;
        }

        next();
    };
}
