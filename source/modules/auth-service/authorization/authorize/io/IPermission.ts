/**
 * Interface for Permission
 */
export interface IPermission
{
    permission_id?: string;
    name: string;
    description?: string;
    label?: string;
    group_id?: string;
    role_id?: string;
    tag?: string;
    created_at?: number;
    updated_at?: number;
}

/**
 * The permission request interface.
 */
export interface IPermissionRequst extends IPermission
{
    id: string;
}

/**
 * Interface for Permission Check
 */
export interface IPermissionCheck
{
    needAll?: string[];
    needAny?: string[];
}
