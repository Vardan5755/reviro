import {
    IShipping
} from "@modules/payment-management-service/services/io/IShipping";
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
    subscription?: ISubscription;
    shipping?: IShipping;
    created_at?: number;
    updated_at?: number;
}
