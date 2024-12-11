import {
    IGroup
} from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";

export interface IUser
{
    id?: string;
    user_id: string;
    google_id: string;
    must_change_password?: boolean;
    password?: string;
    first_name: string;
    image?: string;
    profile_picture?: string;
    last_name: string;
    email: string;
    groups?: IGroup[];
    roles?: IRole[];
    created_at: number;
    updated_at: number;
}
