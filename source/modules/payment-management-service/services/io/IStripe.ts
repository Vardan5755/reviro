import {
    ICompany
} from "../../../company-management-service/services/io/ICompany";
import { ISubscription } from "./ISubscription";

export interface IStripeEntity
{
    id: string;
    object: string;
    created: string;
}

export interface ICreateSubscription
{
    subscription_body: {
        location_id: string;
        company_id: string;
        currency: string;
        recurring: {
            interval: string;
            interval_count: number;
        };
        phases: Array<{
            trial: number;
            price_id: string;
            iterations: number;
        }>;
    };
    company: ICompany;
    subscription: ISubscription;
}

export interface IPrice extends IStripeEntity
{
    product: string;
    unit_amount: number;
    active: boolean;
    type: "one_time" | "recurring";
    billing_scheme: "per_unit" | "tiered";
    currency: string;
    recurring: IRecurring;
}

export interface IRecurring
{
    interval: "day" | "week" | "month" | "year";
    interval_count: number;
}

export enum LicenceBillingCycle
{
    MONTHLY = "monthly",
    QUARTERLY = "quarterly",
    SEMI_ANNUALLY = "semi-annually",
    ANNUALLY = "annually",
    BI_ANNUALLY = "bi-annually"
}

export const LicenceBillingCycleMap: Record<LicenceBillingCycle, number> = {
    [LicenceBillingCycle.MONTHLY]: 1,
    [LicenceBillingCycle.QUARTERLY]: 3,
    [LicenceBillingCycle.SEMI_ANNUALLY]: 6,
    [LicenceBillingCycle.ANNUALLY]: 12,
    [LicenceBillingCycle.BI_ANNUALLY]: 24
};

export enum StripeEntityValidationTypes
{
    CUSTOMER = "CUSTOMER",
    SUBSCRIPTION = "SUBSCRIPTION",
    SUBSCRIPTION_SCHEDULE = "SUBSCRIPTION_SCHEDULE",
    CHARGE = "CHARGE",
    PRODUCT = "PRODUCT",
    PRICE = "PRICE",
    PRICES = "PRICES"
}
