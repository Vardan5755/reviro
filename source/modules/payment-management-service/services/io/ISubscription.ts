export interface ISubscription
{
    subscription_id: string;
    location_id: string;
    subscription_duration: string;
    subscription_trial_duration: number;
    subscription_start_date: number;
    subscription_billing_start_date: number;
    licence_fee: number;
    social_contribution_fee: string;
    licence_billing_cycle: string;
    created_at?: number;
    updated_at?: number;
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
