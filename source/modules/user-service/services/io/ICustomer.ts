import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import { ISubscription } from "@modules/payment-service/services/io/ISubscription";
import { IStripeCommon } from "@common/io/IStripe";

export interface ICustomer extends Partial<ICustomerOnboardingSelf>, Partial<IStripeCommon>
{
    id?: string;
    customer_id: string;
    customer_short_id: string;
    google_id?: string;
    first_name: string;
    last_name: string;
    customer_call_date: number;
    phone_number?: string;
    onboarding_status?: OnboardingStatuses;
    image?: string;
    must_change_password?: boolean;
    email: string;
    is_self_onboarded?: boolean;
    password?: string;
    profile_picture?: string;
    gender: string;
    title: string;
    landline_number?: string;
    source_of_client: string;
    stripe_account: string;
    responsible_sales_agent: string;
    business_goals: string[];
    lead_id: string;
    stripe_client_secret?: string;
    companies?: Partial<ICompany>[];
    groups?: IGroup[];
    roles?: IRole[];
    permissions?: string[];
    created_at?: number;
    updated_at?: number;
}

export interface ICustomerOnboardingSelf
{
    is_role_needed: boolean;
    access_token: string;
}

export interface ICustomerOnboarding
{
    customer: ICustomer;
    companies: ICompanyOnboarding[];
}

export interface ICompanyOnboarding
{
    company_id?: string;
    customer_id?: string;
    name: string;
    image: string;
    website: string;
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
    place_id: string;
    address: string;
    name: string;
    slug: string;
    heroboard_name: string;
    link?: string;
    nature_of_business?: string;
    same_as_billing: boolean;
    is_heroboard_active: boolean;
    is_initial_fetch: boolean;
    shipping: IShipping;
}

export enum OnboardingStatuses
{
    CREATED = "CREATED",
    INCOMPLETE = "INCOMPLETE",
    PASSWORD_CREATED = "PASSWORD_CREATED",
    PAYMENT_METHOD_ATTACHED = "PAYMENT_METHOD_ATTACHED",
    PAYMENT_CREATED = "PAYMENT_CREATED",
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
    CONTRACT_SIGNED = "CONTRACT_SIGNED",
    LOCATION_CREATED = "LOCATION_CREATED",
    PENDING = "PENDING",
    SUCCESS = "SUCCESS",
    CALL_COMPLETED = "CALL_COMPLETED",
}
