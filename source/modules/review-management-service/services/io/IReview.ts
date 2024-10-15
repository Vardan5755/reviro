export interface IReview
{
    review_id?: string;
    location_id: string;
    user_id: string;
    comment: string;
    is_paid: boolean;
    updated_at?: number;
    created_at?: number;
}

export interface IUniquePlaces
{
    placeId: string;
    locationId: string;
}
