import {
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    IShipping
} from "@modules/payment-management-service/services/io/IShipping";
import {
    IReview
} from "@modules/review-management-service/services/io/IReview";
import {
    ISubscription
} from "../../../payment-management-service/services/io/ISubscription";

export interface ILocation
{
    location_id?: string;
    company_id?: string;
    customer_id?: string;
    place_id: string;
    image?: string;
    google_id: string;
    address: string;
    slug: string;
    link?: string;
    reviews?: IReview[];
    subscription?: ISubscription;
    shipping?: IShipping;
    location_metrics?: ILocationMetrics;
    created_at?: number;
    updated_at?: number;
}
