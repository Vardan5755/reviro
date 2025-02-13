export interface IAdversusPayload
{
    gender: string;
    title: string;
    stripe_client_secret: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    landline_number: string;
    email: string;
    source_of_client: string;
    stripe_account: string;
    responsible_sales_agent: string;
    business_goals: string;
    lead_id: string;
    name: string;
    address: string;
    company_name?: string;
    website: string;
    nature_of_business: string;
    size: string;
    street: string;
    esign_template_id: string;
    customer_address: string;
    customer_vat: string;
    customer_zip: string;
    customer_city: string;
    customer_name: string;
    contract_start_date: string;
    customer_country: string;
    city: string;
    country: string;
    postcode: string;
    vat_number: string;
    stripe_customer_id: string;
    monthly_price_id: string;
    annual_price_id: string;
    one_off_price_id: string;
    location_count?: number;
    quantity: number;
    phone: string;
    duration: number;
    start_date: string;
    trial_duration: number;
    licence_fee: number;
    currency: string;
    price_id: string;
    social_contribution_fee: string;
    licence_billing_cycle: string;
    period_1: string;
    price_id_1: string;
    period_2: string;
    price_id_2: string;
    period_3: string;
    price_id_3: string;
    period_4: string;
    price_id_4: string;
    period_5: string;
    price_id_5: string;
    period_6: string;
    price_id_6: string;
}

export interface IAdversusResponse
{
    self_onboarding_url: string;
}
