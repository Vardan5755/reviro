import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { ICommonFetchParams } from "@common/io/ICustomService";
import { ICustomerOrderItem } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { IOrderItem } from "@modules/fulfillment-service/services/order/io/IOrder";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { IRegion } from "@modules/region-service/services/io/IRegion";
import { IPaginationParams } from "@utils/pagination/app/io/IPagination";

export interface IItem
{
    id?: string;
    item_id: string;
    name: string;
    price_per_batch: number;
    currency: string;
    language: string;
    batch_size: number;
    batch_quantity: number;
    status: string;
    template: string;
    preview: string;
    description?: string;
    heroboard_url: string;
    order_quantity?: number;
    received_quantity?: number;
    min_order_quantity: number;
    threshold_quantity: number;
    partners?: IPartner[];
    partner?: IPartner;
    order_items?: IOrderItem;
    customer_order_items?: ICustomerOrderItem;
    batch_urls?: string[];
    created_at?: number;
    updated_at?: number;
    deleted_at?: number;
}

export interface IPartnerItems extends IItem
{
    current_stock?: number;
    item?: IItem;
    partner: IPartner;
}

export interface IFlattenedInventoryItem extends IItem
{
    partner: IPartner & { region: IRegion };
    current_stock: number;
    is_out_of_stock: boolean;
}

export interface IItemFetchParams extends IPaginationParams, ICommonFetchParams
{
    partner_id?: string;
}

export interface IItemIdPartnerId
{
    item_id: string;
    partner_id?: string | null;
}

export enum ItemValidationTypes
{
    INVENTORY = "INVENTORY",
    INVENTORIES_PLAIN = "INVENTORIES_PLAIN"
}

export type ItemValidation = ItemValidationTypes | ValidationTypes;
