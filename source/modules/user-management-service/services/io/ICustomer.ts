import {
    IGroup
} from "@modules/authentication-management-service/authorization/authorize/io/IGroup";
import {
    IRole
} from "@modules/authentication-management-service/authorization/authorize/io/IRole";
import {
    ICompany
} from "@modules/company-management-service/services/io/ICompany";
import {
    IBilling
} from "@modules/payment-management-service/services/io/IBilling";
import {
    IShipping
} from "@modules/payment-management-service/services/io/IShipping";
import {
    ISubscription
} from "@modules/payment-management-service/services/io/ISubscription";

export interface ICustomer
{
    customer_id: string;
    google_id?: string;
    first_name: string;
    last_name: string;
    image?: string;
    email: string;
    is_active?: boolean;
    password?: string;
    profile_picture?: string;
    gender: string;
    landline_number: number;
    source_of_client: string;
    responsible_sales_agent: string;
    business_goals: string[];
    lead_id: string;
    companies?: ICompany[];
    groups?: IGroup[];
    roles?: IRole[];
    created_at?: number;
    updated_at?: number;
}

export interface ICustomerOnboarding
{
    customer: ICustomer;
    companies: ICompanyOnboarding[];
}

export interface ICompanyOnboarding
{
    name: string;
    image: string;
    website: string;
    nature_of_business: string;
    size: string;
    billing: IBilling;
    locations: ISpot[];
    subscription: ISubscription;
}

export interface ISpot
{
    image: string;
    startup_box?: boolean;
    google_id: string;
    address: string;
    slug: string;
    link: string;
    same_as_billing: boolean;
    shipping: IShipping;
}
