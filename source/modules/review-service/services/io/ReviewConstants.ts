import {
    ReviewSentiment,
    ReviewSource
} from "@modules/review-service/services/io/IReview";
import { BinaryToTextEncoding } from "crypto";

export class ReviewConstants
{
    public static readonly PLACE_ID: string = "place_id";
    public static readonly LOCATION_ID: string = "location_id";
    public static readonly COMPANY_ID: string = "company_id";
    public static readonly CUSTOMER_ID: string = "customer_id";
    public static readonly REVIEWS: string = "reviews";
    public static readonly SEPARATOR: string = " ";
    public static readonly SHA_256: string = "sha256";
    public static readonly HEX: BinaryToTextEncoding = "hex";
    public static readonly REVIEW_HASH: string = "review_hash";
    public static readonly REVIEW_ID: string = "review_id";
    public static readonly RATING: string = "rating";
    public static readonly BAD: ReviewSentiment = "bad";
    public static readonly GOOD: ReviewSentiment = "good";
    public static readonly GOOGLE: ReviewSource = "google";
    public static readonly REVIRO: ReviewSource = "reviro";
    public static readonly RATING_THRESHOLD: number = 3.5;
    public static readonly IS_INITIAL_FETCH: string = "is_initial_fetch";
    public static IS_HEROBOARD_ACTIVE: string = "is_heroboard_active";
}
