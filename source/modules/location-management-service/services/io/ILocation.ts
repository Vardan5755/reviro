import {
    ISubscription
} from "../../../payment-management-service/services/io/ISubscription";

export interface ILocation
{
    location_id?: string;
    company_id?: string;
    place_id: string;
    image_url?: string;
    google_id: string;
    address: string;
    slug: string;
    link: string;
    place: string;
    subscription?: ISubscription;
    created_at: number;
    updated_at: number;
}
