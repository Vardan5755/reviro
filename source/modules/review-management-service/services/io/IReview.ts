import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";

export interface IReview
{
    review_id?: string;
    location_id: string;
    reviewer_id: string;
    review_hash: string;
    text?: string;
    author_name: string;
    author_url: string;
    rating: number;
    time: number;
    type: "good" | "bad";
    reviewer?: Partial<IReviewer>;
    is_paid: boolean;
    updated_at?: number;
    created_at?: number;
}

export interface IUniquePlaces
{
    placeId: string;
    locationId: string;
}

export interface IPlaceResponse
{
    location_id?: string;
    rating?: number;
    reviews?: IReview[];
}
