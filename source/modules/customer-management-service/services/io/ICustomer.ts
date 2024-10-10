export interface ICustomer
{
    customer_id: string;
    google_id: string;
    first_name: string;
    last_name: string;
    email: string;
    password?: string;
    status: string;
    profile_picture: string;
    created_at: number;
    gender: string;
    landing_number: number;
    source_of_client: string;
    responsible_sales_agent: string;
    business_goals: string;
    lead_id: string;
    updated_at: number;
}
