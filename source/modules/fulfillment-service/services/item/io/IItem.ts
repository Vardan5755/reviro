import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";

export interface IItem
{
    id?: string;
    item_id: string;
    name: string;
    price_per_batch: number;
    currency: string;
    language: string;
    batch_size: string;
    status: string;
    template: string;
    preview: string;
    description?: string;
    min_order_quantity: number;
    threshold_quantity: number;
    partners?: IPartner[];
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
