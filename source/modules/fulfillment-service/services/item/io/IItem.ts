import { IPartner } from "@config/db/models/Partner";

export interface IItem
{
    id?: string;
    item_id: string;
    name: string;
    price_per_batch: string;
    batch_size: string;
    status: string;
    region: string;
    template: string;
    preview: string;
    description?: string;
    min_order_quantity: number;
    threshold_quantity: number;
    partners?: IPartner[];
    created_at?: number;
    updated_at?: number;
}

