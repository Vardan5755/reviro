import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { IPeriod, ISubscription } from "@modules/payment-service/services/io/ISubscription";

export interface IBaseEvent<T>
{
    eventName: Actions;
    eventData: T;
}

export interface IBaseEventData
{
    eventName: Actions;
}

export interface ICreatePayment
{
    company_id: string;
    customer_id: string;
    name: string;
    first_name: string;
    last_name: string;
    phone: string;
    email: string;
    stripe_customer_id?: string;
    stripe_account: string;
    one_off_price_id?: string;
    monthly_price_id?: string;
    annual_price_id?: string;
    periods?: IPeriod[];
    subscription: ISubscription;
    billing: Partial<IBilling>;
    locations?: Partial<ILocation>[];
    locationsCount: number;
}

export interface ICreateSignupPayment
{
    company_id: string;
    customer_id: string;
    phone: string;
    email: string;
    stripe_account: string;
    price_id: string;
    stripe_customer_id?: string;
    subscription: ISubscription;
}

export interface ISubscriptionQuantityIncrement
{
    company_id: string;
    increment_by: number;
}

export interface ICreatePaymentCompanyData
{
    company: Partial<ICompany>;
    locations: ILocation[];
}
