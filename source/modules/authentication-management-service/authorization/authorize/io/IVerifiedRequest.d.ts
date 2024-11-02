import {
    CustomRequest,
    RequestSource
} from "../../../../../utils/http/CustomRequest";
import { IUser } from "../../../../user-management-service/services/io/IUser";
import { IToken } from "../../verify/jwt/io/IToken";
import {
    ICustomer
} from "../../../../customer-management-service/services/io/ICustomer";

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
    user?: LoggedInUser;
    token?: IToken;
    source?: RequestSource;
}

export type LoggedInUser = IUser | ICustomer;
