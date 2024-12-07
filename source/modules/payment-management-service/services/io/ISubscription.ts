export interface ISubscription
{
    subscription_id?: string;
    location_id?: string;
    customer_id?: string;
    company_id?: string;
    duration: string;
    trial_duration: number;
    start_date: number;
    billing_start_date: number;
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
    licence_fee: number;
    price_id: string;
}

export const IntervalCount: Record<string, number> = {
    "monthly": 1,
    "quarterly": 3,
    "semi-annually": 6,
    "annually": 12,
    "bi-annually": 24
};

export const SubscriptionDuration: Record<string, number> = {
    "1 month": 1,
    "12 months": 12,
    "24 months": 24,
    "36 months": 36
};
