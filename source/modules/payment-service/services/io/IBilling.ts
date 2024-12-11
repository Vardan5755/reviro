export interface IBilling
{
    id?: string;
    billing_id: string;
    company_id: string;
    customer_id: string;
    street: string;
    city: string;
    country: string;
    postcode: string;
    vat_number?: string;
    created_at?: number;
    updated_at?: number;
}
