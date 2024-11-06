import {
    IBilling
} from "../../../payment-management-service/services/io/IBilling";
import {
    ISubscription
} from "../../../payment-management-service/services/io/ISubscription";

export interface ILocation
{
    location_id: string;
    company_id: string;
    place_id: string;
    image_url?: string;
    google_id: string;
    address: string;
    slug: string;
    link: string;
    place: string;
    billing?: IBilling;
    subscription?: ISubscription;
    created_at: number;
    updated_at: number;
}
