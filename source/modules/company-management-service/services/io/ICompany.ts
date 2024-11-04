import {
    ILocation
} from "../../../location-management-service/services/io/ILocation";
import {
    ICustomer
} from "../../../customer-management-service/services/io/ICustomer";

export interface ICompany
{
    company_id: string;
    customer_id?: string;
    payment_method_id?: string;
    name: string;
    website?: string;
    size?: string;
    nature_of_business?: string;
    customer?: ICustomer;
    locations?: ILocation[];
    created_at: number;
    updated_at: number;
}
