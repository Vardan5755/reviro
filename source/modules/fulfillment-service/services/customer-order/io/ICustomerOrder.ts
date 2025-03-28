import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";

export interface ICustomerOrder
{
    id?: string;
    customer_order_id: string;
    customer_id: string;
    company_id: string;
    location_id: string;
    amount: number;
    priority: string;
    status: string;
    customer?: ICustomer;
    company?: ICompany;
    location?: ILocation;
    created_at?: number;
    updated_at?: number;
}
