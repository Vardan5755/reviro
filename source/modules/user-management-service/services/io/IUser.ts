import {
    IPermission
} from "@modules/authentication-management-service/authorization/authorize/io/IPermission";
import {
    IGroup
} from "../../../authentication-management-service/authorization/authorize/io/IGroup";
import {
    IRole
} from "../../../authentication-management-service/authorization/authorize/io/IRole";

export interface IUser
{
    user_id: string;
    google_id: string;
    must_change_password?: boolean;
    password?: string;
    first_name: string;
    last_name: string;
    email: string;
    groups?: IGroup[];
    roles?: IRole[];
    permissions?: IPermission[];
    created_at: number;
    updated_at: number;
}
