import { ICompany } from "../../../company-management-service/services/io/ICompany";
import { ILocation } from "../../../location-management-service/services/io/ILocation";
import { ISubscription } from "../../../payment-management-service/services/io/ISubscription";
import { IBilling } from "../../../payment-management-service/services/io/IBilling";

export interface ICustomer
{
    customer_id: string;
    google_id: string;
    first_name: string;
    last_name: string;
    email: string;
    is_active: boolean;
    password?: string;
    profile_picture: string;
    gender: string;
    landing_number: number;
    source_of_client: string;
    responsible_sales_agent: string;
    business_goals: string;
    lead_id: string;
    created_at: number;
    updated_at: number;
}

export interface ICustomerOnboarding
{
    first_name: string;
    last_name: string;
    email: string;
    gender: string;
    landing_number: number;
    source_of_client: string;
    responsible_sales_agent: string;
    business_goals: string;
    lead_id: string;
    companies: ICompany[];
    locations: ILocation[];
    billings: IBilling[];
    subscriptions: ISubscription[];
}
