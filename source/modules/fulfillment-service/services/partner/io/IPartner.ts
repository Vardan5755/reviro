import { IRegion } from "@modules/region-service/services/io/IRegion";
import { IUser } from "@modules/user-service/services/io/IUser";

export interface IPartner
{
    id?: string;
    partner_id: string;
    region_id: string;
    name: string;
    status: string;
    type: string;
    created_at?: number;
    updated_at?: number;
    region?: IRegion;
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
