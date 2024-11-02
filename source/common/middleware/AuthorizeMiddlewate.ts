import { NextFunction, Request, Response } from "express";
import {
    Authorize
} from "../../modules/authentication-management-service/authorization/authorize/Authorize";
import { CustomRequest } from "../../utils/http/CustomRequest";
import { IAuthorizedData } from "../../utils/http/io/IAuthorizedData";
import { ServerError } from "../../errors/ServerError";
import {
    IVerifiedRequest,
    LoggedInUser
} from "../../modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";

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
        throw new Error("Can not request authorization status with empty access levels");
    }

    return async (req: Request, res: Response, next: NextFunction) =>
    {
        const user: LoggedInUser = (<IVerifiedRequest>req).service_data.user;

        if (!user)
        {
            next(new ServerError(ServerError.INTERNAL, "Error while checking permissions: Cannot get user permissions."));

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
