/**
 * Interface for the token object.
 */
export interface IToken
{
    _id?: any;
    name?: string;
    site_id?: string;
    authorization?: {
        groups: string[];
        roles: string[];
        permissions: string[];
    };
    token?: string;
    created_at?: number;
    updated_at?: number;
}
