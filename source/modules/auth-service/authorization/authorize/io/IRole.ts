import { IPermission } from "./IPermission";

/**
 * The role interface.
 */
export interface IRole
{
    role_id: string;
    partner_id?: string;
    name: string;
    description?: string;
    label?: string;
    is_editable: boolean;
    permissions?: IPermission[];
    created_at: number;
    updated_at: number;
}

/**
 * The role request interface.
 */
export interface IRoleRequest extends IRole
{
    id: string;
}
