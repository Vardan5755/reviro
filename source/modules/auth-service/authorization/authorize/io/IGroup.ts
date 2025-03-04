import { IPermission } from "./IPermission";
import { IRole } from "./IRole";

/**
 * The group interface.
 */
export interface IGroup
{
    group_id: string;
    name: string;
    description?: string;
    label?: string;
    roles?: IRole[];
    permissions?: IPermission[];
    created_at: number;
    updated_at: number;
}

/**
 * The grooup request interface.
 */
export interface IGroupRequest extends IGroup
{
    id: string;
}
