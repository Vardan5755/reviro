export interface IBilling
{
    billing_id: string;
    company_id: string;
    customer_id: string;
    address: string;
    street: string;
    city: string;
    country: string;
    country_code: string;
    postcode: string;
    vat_number?: string;
    payment_method: string;
    tax_id: string;
    created_at?: number;
    updated_at?: number;
}
