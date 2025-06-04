import OrderItems from "@config/db/models/OrderItems";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { IPaginationParams } from "@utils/pagination/app/io/IPagination";
import { Transaction } from "sequelize";

export interface IOrder
{
    id?: string;
    order_id: string;
    order_short_id: string;
    partner_id: string;
    status: string;
    files_path: string;
    items?: IItem[];
    partner?: IPartner;
    created_at?: number;
    updated_at?: number;
}

export interface IOrderItem
{
    order_id: string;
    item_id: string;
    order_quantity: number;
    received_quantity: number;
    batch_size: number;
    min_order_quantity: number;
    threshold_quantity: number;
}

export interface IGenerateBatchesForOrder
{
    orderId: string;
    items: IItem[];
    orderItems: OrderItems[];
    transaction: Transaction;
}

export interface IOrderFetchParams extends IPaginationParams
{
    partner_id?: string;
}

export interface IOrderFilesInfo
{
    files_path: string;
    file_name: string;
}

export enum OrderStatus
{
    ORDER_CREATED = "ORDER_CREATED",
    ORDER_SENT = "ORDER_SENT",
    ORDER_APPROVED = "ORDER_APPROVED",
    ORDER_RECEIVED = "ORDER_RECEIVED",
    ORDER_CANCELLED = "ORDER_CANCELLED",
    ORDER_COMPLETED = "ORDER_COMPLETED",
}
