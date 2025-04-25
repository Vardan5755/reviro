import { IRecurring } from "@modules/payment-service/services/stripe/io/IStripe";

export interface ISubscription
{
    id?: string;
    subscription_id?: string;
    customer_id?: string;
    company_id?: string;
    duration: number;
    trial_duration: number;
    start_date: number;
    licence_fee: number;
    price_id: string;
    currency: string;
    social_contribution_fee: string;
    licence_billing_cycle: string;
    periods?: IPeriod[];
    created_at?: number;
    updated_at?: number;
}

export interface IPeriod
{
    period: string;
    amount: number;
}

export const IntervalCount: Record<string, number> = {
    "monthly": 1,
    "quarterly": 3,
    "semi-annually": 6,
    "annually": 12,
    "bi-annually": 24
};

export enum BillingCycle
{
    MONTHLY = "monthly",
    QUARTERLY = "quarterly",
    SEMI_ANNUALLY = "semi-annually",
    ANNUALLY = "annually",
    BI_ANNUALLY = "bi-annually"
}

export const BillingCycles: Record<string, IRecurring> = {
    "monthly": {
        interval: "month",
        interval_count: 1
    },
    "quarterly": {
        interval: "month",
        interval_count: 3
    },
    "semi-annually": {
        interval: "month",
        interval_count: 6
    },
    "annually": {
        interval: "year",
        interval_count: 1
    },
    "bi-annually": {
        interval: "year",
        interval_count: 2
    }
};

