import {
    IGroup
} from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";

export interface IUser
{
    id?: string;
    user_id: string;
    google_id: string;
    partner_id: string;
    parent_id: string;
    must_change_password?: boolean;
    password?: string;
    first_name: string;
    last_name: string;
    gender: string;
    title: string;
    phone_number?: string;
    landline_number?: string;
    is_active: boolean;
    is_editable: boolean;
    is_external: boolean;
    image?: string;
    profile_picture?: string;
    email: string;
    groups?: IGroup[];
    roles?: IRole[];
    created_at: number;
    updated_at: number;
}
