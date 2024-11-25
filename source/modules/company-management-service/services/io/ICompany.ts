import {
    IBilling
} from "@modules/payment-management-service/services/io/IBilling";
import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import {
    ILocation
} from "../../../location-management-service/services/io/ILocation";

export interface ICompany
{
    company_id: string;
    customer_id?: string;
    payment_method_id?: string;
    stripe_id?: string;
    image?: string;
    name: string;
    website?: string;
    size?: string;
    nature_of_business?: string;
    customer?: ICustomer;
    locations?: ILocation[];
    billing?: IBilling;
    created_at: number;
    updated_at: number;
}

export interface ICompanyMetrics
{
    company_id: string;
    total_reviews: number;
    total_good: number;
    total_bad: number;
    total_subscription_amount: number;
    created_at: number;
    updated_at: number;
}
