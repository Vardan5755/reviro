import { ICompanyMetrics } from "@modules/company-service/services/io/IMetrics";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import {
    ISubscription
} from "@modules/payment-service/services/io/ISubscription";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";

export interface ICompany
{
    id?: string;
    company_id: string;
    customer_id?: string;
    payment_method_id?: string;
    stripe_customer_id?: string;
    image?: string;
    name: string;
    website?: string;
    size?: string;
    nature_of_business?: string;
    stripe_account: string;
    stripe_subscription_id: string;
    payment_method_last_4: string;
    payment_method_type: string;
    customer?: Partial<ICustomer>;
    locations?: Partial<ILocation>[];
    billing?: IBilling;
    subscription?: ISubscription;
    company_metrics?: Partial<ICompanyMetrics>;
    created_at: number;
    updated_at: number;
}
