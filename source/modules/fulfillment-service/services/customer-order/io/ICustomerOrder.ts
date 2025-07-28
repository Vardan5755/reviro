import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";

export interface ICustomerOrder
{
    id?: string;
    customer_order_id: string;
    customer_order_short_id: string;
    customer_id: string;
    company_id: string;
    location_id: string;
    partner_id: string;
    priority: string;
    status: string;
    image: string;
    tracking_id: string;
    amount: number;
    customer?: ICustomer;
    company?: ICompany;
    location?: ILocation;
    partner?: IPartner;
    items: Partial<IItem>[];
    created_at?: number;
    updated_at?: number;
}

export interface ICustomerOrderStatusUpdate
{
    status: string;
    ids: string[];
}

export interface ICustomerOrderItem
{
    item_id: string;
    batch_quantity?: number;
    order_quantity: number;
    batch_size: number;
    customer_order_id: string;
}

export interface IAssignCustomerOrder
{
    id: string;
    redirect_url: string;
    tracking_id: string;
    image: string;
    status: string;
    assignments: IAssignment[];
}

export interface IAssignment
{
    item_id: string;
    batch_quantity: number;
    order_quantity: number;
    batch_urls: string[];
}

export interface IInventoryItemUpdate
{
    items: Partial<IItem>[];
}

export enum CustomerOrderStatus
{
    NEW = "NEW",
    IN_PROCESS = "IN_PROCESS",
    WAITING_FOR_SHIPPING = "WAITING_FOR_SHIPPING",
    SHIPPED = "SHIPPED",
    COMPLETED = "COMPLETED",
}
