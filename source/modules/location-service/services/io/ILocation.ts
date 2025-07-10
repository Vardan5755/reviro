import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import { ISubscription } from "@modules/payment-service/services/io/ISubscription";
import { IReview } from "@modules/review-service/services/io/IReview";

export interface ILocation
{
    id?: string;
    location_id?: string;
    company_id?: string;
    customer_id?: string;
    company_name?: string;
    stripe_customer_id?: string;
    place_id: string;
    image?: string;
    google_id: string;
    address?: string;
    name: string;
    slug: string;
    heroboard_name: string;
    nature_of_business?: string;
    formal_language_enabled?: boolean;
    link?: string;
    is_heroboard_active: boolean;
    startup_box?: boolean;
    is_initial_fetch: boolean;
    access_token?: string;
    reviews?: IReview[];
    shipping?: IShipping;
    subscription?: ISubscription;
    location_metrics?: ILocationMetrics;
    created_at?: number;
    updated_at?: number;
}

export interface ILocationBulk
{
    company_id: string;
    customer_id: string;
    locations: ILocation[];
    subscription: ISubscription;
}

export interface ILocationBulkSelf
{
    email: string;
    locations: Partial<ILocation>[];
}

export interface IOldestDate
{
    timestamp: number;
}
