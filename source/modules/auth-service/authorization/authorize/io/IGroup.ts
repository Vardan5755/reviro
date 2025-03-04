import { IRole } from "./IRole";
import { IPermission } from "./IPermission";

/**
 * The group interface.
 */
export interface IGroup
{
    group_id: string;
    name: string;
    description?: string;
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
