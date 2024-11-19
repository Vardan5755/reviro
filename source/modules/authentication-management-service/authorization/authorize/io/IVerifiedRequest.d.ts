import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";
import { IUser } from "@modules/user-management-service/services/io/IUser";
import { CustomRequest, RequestSource } from "@utils/http/CustomRequest";
import { JwtPayload } from "jsonwebtoken";
import { IToken } from "../../verify/jwt/io/IToken";

/**
 * Interface representing a verified request.
 */
export interface IVerifiedRequest extends CustomRequest
{
    service_data?: IServiceData;
}

/**
 * Interface representing the service data.
 */
export interface IServiceData
{
    verified_user?: LoggedInUser;
    token?: IToken;
    source?: RequestSource;
    jwtPayload?: JwtPayload;
}

export type LoggedInUser = IUser | ICustomer | IReviewer;
