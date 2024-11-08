import {
    IGroup
} from "../../../authentication-management-service/authorization/authorize/io/IGroup";
import {
    IRole
} from "../../../authentication-management-service/authorization/authorize/io/IRole";
import {
    ILocation
} from "../../../location-management-service/services/io/ILocation";
import {
    IReview
} from "../../../review-management-service/services/io/IReview";

export interface IReviewer
{
    reviewer_id: string;
    google_id: string;
    password?: string;
    location_id: string;
    first_name: string;
    last_name: string;
    email: string;
    profile_picture: string;
    groups?: IGroup[];
    roles?: IRole[];
    locations?: ILocation[];
    reviews?: IReview[];
    created_at: number;
    updated_at: number;
}
