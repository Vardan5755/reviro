export interface IShipping
{
    shipping_id?: string;
    location_id?: string;
    company_id?: string;
    customer_id?: string;
    street: string;
    city: string;
    country: string;
    country_code: string;
    postcode: string;
    created_at?: number;
    updated_at?: number;
}
