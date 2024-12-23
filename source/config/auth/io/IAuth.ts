import { LoginTypes } from "@common/io/LoginTypes";

export interface IAuthUserPayload
{
    id?: string;
    login_type: LoginTypes;
    heroboard_id?: string;
}
