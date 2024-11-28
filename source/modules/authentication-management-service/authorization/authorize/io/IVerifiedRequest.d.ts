import {
    IGroup
} from "@modules/authentication-management-service/authorization/authorize/io/IGroup";
import {
    IRole
} from "@modules/authentication-management-service/authorization/authorize/io/IRole";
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
    verified_user?: IUserProfile;
    token?: IToken;
    source?: RequestSource;
    jwtPayload?: JwtPayload;
}

export type LoggedInUser = IUser | ICustomer | IReviewer;

export interface IUserProfile
{
    id: string;
    access_token: string;
    image: string;
    login_type: string;
    google_id?: string;
    first_name: string;
    last_name: string;
    email: string;
    groups?: IGroup[];
    roles?: IRole[];
    created_at: number;
    updated_at: number;
}
