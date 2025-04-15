import { IRegion } from "@modules/region-service/services/io/IRegion";
import { IUser } from "@modules/user-service/services/io/IUser";
import { IPaginationParams } from "@utils/pagination/app/io/IPagination";

export interface IPartner
{
    id?: string;
    partner_id: string;
    region_id: string;
    name: string;
    status: string;
    type: string;
    region?: IRegion;
    users?: IUser[];
    partner_items?: Partial<IPartnerItem>[];
    partner_item?: Partial<IPartnerItem>;
    created_at?: number;
    updated_at?: number;
}

export interface IPartnerItem
{
    partner_id: string;
    item_id: string;
    current_stock: number;
}

export interface IPartnerFetchParams extends IPaginationParams
{
    iso?: string;
}

export enum PartnerStatus
{
    ACTIVE = "active",
    INACTIVE = "inactive"
}

export enum PartnerType
{
    WAREHOUSE = "warehouse",
    ADMIN = "admin"
}
