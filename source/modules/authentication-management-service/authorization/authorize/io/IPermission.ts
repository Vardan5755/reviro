/**
 * Interface for Permission
 */
export interface IPermission
{
    permission_id?: string;
    name: string;
    description?: string;
    group_id?: string;
    role_id?: string;
    tag?: string;
    created_at?: number;
    updated_at?: number;
}

/**
 * Interface for Permission Check
 */
export interface IPermissionCheck
{
    needAll?: string[];
    needAny?: string[];
}
