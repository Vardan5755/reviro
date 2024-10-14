export interface IBilling
{
    billings_id: string;
    company_id: string;
    customer_id: string;
    billing_address: string;
    billing_street: string;
    billing_city: string;
    billing_country: string;
    billing_postal_code: string;
    payment_method: string;
    tax_id: string;
    created_at?: number;
    updated_at?: number;
}
