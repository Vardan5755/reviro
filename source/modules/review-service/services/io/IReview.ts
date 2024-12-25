import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";

export interface IReview
{
    id?: string;
    review_id?: string;
    location_id: string;
    company_id: string;
    reviewer_id: string;
    review_hash: string;
    text?: string;
    author_name: string;
    author_url: string;
    rating: number;
    time: number;
    location?: ILocation;
    sentiment: ReviewSentiment;
    source: ReviewSource;
    reviewer?: Partial<IReviewer>;
    is_paid: boolean;
    updated_at?: number;
    created_at?: number;
}

export type ReviewSentiment = "good" | "bad";

export type ReviewSource = "google" | "reviro";

export interface IUniquePlace
{
    placeId: string;
    locationId: string;
    companyId: string;
}

export interface IPlaceResponse
{
    location_id?: string;
    rating?: number;
    reviews?: IReview[];
}
