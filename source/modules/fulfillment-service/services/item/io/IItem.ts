import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import {
    IOrderItem
} from "@modules/fulfillment-service/services/order/io/IOrder";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";

export interface IItem
{
    id?: string;
    item_id: string;
    name: string;
    price_per_batch: number;
    currency: string;
    language: string;
    batch_size: number;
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
    order_items?: IOrderItem;
    created_at?: number;
    updated_at?: number;
}

export interface IPartnerItems extends IItem
{
    current_stock?: number;
    item?: IItem;
    partner: IPartner;
}

export enum ItemValidationTypes
{
    INVENTORY = "INVENTORY",
}

export type ItemValidation = ItemValidationTypes | ValidationTypes;
