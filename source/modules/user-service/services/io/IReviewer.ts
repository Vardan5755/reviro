import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IReview } from "@modules/review-service/services/io/IReview";

export interface IReviewer
{
    id?: string;
    reviewer_id: string;
    google_id: string;
    location_id: string;
    first_name: string;
    last_name: string;
    image?: string;
    email: string;
    profile_picture: string;
    groups?: IGroup[];
    roles?: IRole[];
    locations?: ILocation[];
    reviews?: IReview[];
    permissions?: string[];
    created_at: number;
    updated_at: number;
}
