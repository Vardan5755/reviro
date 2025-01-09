import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";

export interface IReview
{
    id?: string;
    email?: string;
    review_id?: string;
    location_id: string;
    full_address: string;
    company_id: string;
    reviewer_id: string;
    review_hash: string;
    text?: string;
    first_name: string;
    last_name: string;
    author_url?: string;
    certificate?: string;
    rating: number;
    time: number;
    location?: ILocation;
    sentiment: ReviewSentiment;
    source: ReviewSource;
    reviewer?: Partial<IReviewer>;
    updated_at?: number;
    created_at?: number;
}

export interface IReviewTask
{
    review_task_id?: string;
    location_id: string;
    company_id: string;
    status: string;
    external_task_id: string;
    results_location: string;
    created_at?: number;
    updated_at?: number;
}

export interface IUniquePlace
{
    placeId?: string;
    locationId: string;
    companyId: string;
    is_initial_fetch?: boolean;
    customer_email?: string;
}

export interface IPlaceResponse
{
    location_id?: string;
    rating?: number;
    reviews?: IReview[];
}

export interface IReviewData
{
    google_id: string;
    author_link: string;
    author_title: string;
    author_id: string;
    author_image: string;
    review_text: string;
    review_img_url: string;
    review_img_urls: Array<string>;
    owner_answer: string | null;
    owner_answer_timestamp: any;
    owner_answer_timestamp_datetime_utc: any;
    review_link: string;
    review_rating: number;
    review_timestamp: number;
    review_datetime_utc: string;
    review_likes: number;
    reviews_id: string;
}

export interface IPLaceResult
{
    name: string;
    full_address: string;
    rating: number;
    reviews: number;
    reviews_data: Array<IReviewData>;
    google_id: string;
    place_id: string;
    reviews_link: string;
    reviews_id: string;
    reviews_per_score: {
        "1": number;
        "2": number;
        "3": number;
        "4": number;
        "5": number;
    };
    location_link: string;
}

export enum OutscraperWebhookStatuses
{
    SUCCESS = "success",
    FAILURE = "failure"
}

export type ReviewSentiment = "good" | "bad";

export type ReviewSource = "google" | "reviro";

