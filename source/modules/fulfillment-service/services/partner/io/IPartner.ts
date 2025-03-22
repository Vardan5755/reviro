import { IUser } from "@modules/user-service/services/io/IUser";

export interface IPartner
{
    id?: string;
    partner_id: string;
    name: string;
    region: string;
    status: string;
    type: string;
    created_at?: number;
    updated_at?: number;
    users?: IUser[];
}

export enum PartnerStatus
{
    ACTIVE = "active",
    INACTIVE = "inactive"
}

export enum PartnerType
{
    WAREHOUSE = "warehouse"
}
