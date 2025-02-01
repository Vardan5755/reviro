import { ICompanyMetrics } from "@modules/company-service/services/io/IMetrics";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";

export interface ICompany
{
    id?: string;
    company_id: string;
    customer_id?: string;
    payment_method_id?: string;
    stripe_id?: string;
    image?: string;
    name: string;
    website?: string;
    size?: string;
    nature_of_business?: string;
    stripe_account: string;
    card_last_4: string;
    customer?: Partial<ICustomer>;
    locations?: Partial<ILocation>[];
    billing?: IBilling;
    company_metrics?: Partial<ICompanyMetrics>;
    created_at: number;
    updated_at: number;
}
