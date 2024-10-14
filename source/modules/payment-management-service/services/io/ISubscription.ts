export interface ISubscription
{
    subscription_id: string;
    customer_id: string;
    company_id: string;
    subscription_duration: string;
    subscription_start_date: number;
    subscription_billing_start_date: number;
    licence_fee: string;
    social_contribution_fee: string;
    licence_billing_cycle: string;
    created_at?: number;
    updated_at?: number;
}
