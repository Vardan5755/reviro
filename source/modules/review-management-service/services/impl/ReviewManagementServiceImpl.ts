import { ValidationResult } from "joi";
import { ReviewDataValidator } from "../validator/ReviewDataValidator";
import { ValidationError } from "../../../../errors/ValidationError";
import { ServerError } from "../../../../errors/ServerError";
import { IReview, IUniquePlaces } from "../io/IReview";
import { Review } from "../../../../config/db/models/Review";
import {
    ILocation
} from "../../../location-management-service/services/io/ILocation";
import {
    LocationManagementServiceImpl
} from "../../../location-management-service/services/LocationManagementServiceImpl";
import pino from "pino";
import { createLogger } from "../../../../utils/logger/Log";
import { PlaceDetailsResponse } from "@googlemaps/google-maps-services-js";
import { IUser } from "../../../user-management-service/services/io/IUser";
import {
    GooglePlacesManager
} from "../../../../config/google-places/GooglePlacesManager";
import { ReviewConstants } from "../io/ReviewConstants";
import Config from "../../../../config/system-config/Config";
import { Place } from "@googlemaps/google-maps-services-js/src/common";
import {
    UserManagementServiceImpl
} from "../../../user-management-service/services/impl/UserManagementServiceImpl";
import { ReviewManagementService } from "../ReviewManagementService";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing reviews.
 */
export class ReviewManagementServiceImpl implements ReviewManagementService
{
    /**
     * Singleton instance of ReviewManagementRouter.
     * @private
     */
    private static instance: ReviewManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use ReviewManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of ReviewManagementRouter.
     *
     * @returns The singleton instance of ReviewManagementRouter.
     */
    public static getInstance(): ReviewManagementService
    {
        if (!ReviewManagementServiceImpl.instance)
        {
            ReviewManagementServiceImpl.instance = new ReviewManagementServiceImpl(Enforce);
        }

        return ReviewManagementServiceImpl.instance;
    }

    /**
     * Creates a new review.
     *
     * @param body - The request body containing review data.
     * @returns The created review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review creation fails.
     */
    public async create(body: {}): Promise<IReview>
    {
        const validation: ValidationResult = ReviewDataValidator.validatecreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let review: Review;

        try
        {
            review = await Review.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <IReview> this.validateOutput(review.dataValues);
    };

    /**
     * Bulk Creates reviews.
     *
     * @param body - The request body containing review data.
     * @returns The created review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review creation fails.
     */
    private async bulkInsertReviews(body: {}[]): Promise<IReview[]>
    {
        const validation: ValidationResult = ReviewDataValidator.validateBulkInsertReviewsRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviews: Review[];

        try
        {
            reviews = await Review.bulkCreate(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to bulk insert review with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        const reviewList: Review[] = [];

        for (let review of reviews)
        {
            reviewList.push(review.get({ plain: true }));
        }

        return <IReview[]> this.validateOutput(reviewList);
    };

    /**
     * Deletes a review by ID.
     *
     * @param body - The request body containing review ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = ReviewDataValidator.validatedeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Review.destroy({ where: { review_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a review.
     *
     * @param body - The request body containing review data.
     * @returns The updated review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review update fails.
     */
    public async update(body: {}): Promise<IReview>
    {
        const validation: ValidationResult = ReviewDataValidator.validateupdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedReview: Review;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedReview]
            ] = await Review.update(updatedValues, {
                where: { review_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedReview)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${id} not found.`);
        }

        return <IReview> this.validateOutput(updatedReview.dataValues);
    }

    /**
     * Gets a review by ID.
     *
     * @param body - The request body containing review ID.
     * @returns The review with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchById(body: {}): Promise<IReview>
    {
        const validation: ValidationResult = ReviewDataValidator.validatefetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let review: Review;

        try
        {
            review = await Review.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get review by id with error:  ${error.message}`);
        }

        if (!review)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${validation.value.id} not found.`);
        }

        return <IReview> this.validateOutput(review.dataValues);
    };

    /**
     * Gets all reviews.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchAll(): Promise<IReview[]>
    {
        let reviews: Review[];

        try
        {
            reviews = await Review.findAll();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all Reviews with error:  ${error.message}`);
        }

        const reviewList: Review[] = [];

        for (let review of reviews)
        {
            reviewList.push(review.get({ plain: true }));
        }

        return <Array<IReview>> this.validateOutput(reviewList);
    };

    /**
     * Gets all reviews from Google Places API and syncs them with the database.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async syncPlaceDetails(): Promise<IReview[]>
    {
        try
        {
            const locations: Partial<ILocation>[] = await this.getLocations();
            const uniquePlaces: IUniquePlaces[] = this.getUniquePlaces(locations);

            const fetchReviewsList: Promise<IReview[]>[] = uniquePlaces.map(async ({
                placeId,
                locationId
            }: IUniquePlaces): Promise<IReview[]> => await this.fetchAndProcessReviews(placeId, locationId));

            const reviewsList: IReview[][] = await Promise.all(fetchReviewsList);
            const reviews: IReview[] = reviewsList.flat();

            return this.bulkInsertReviews(<Array<IReview>> this.validateOutput(reviews));
        }
        catch (error)
        {
            logger.error("Error syncing place details:", error.message);
            throw new ServerError(ServerError.INTERNAL, `Failed to sync place details. ${error.message}`);
        }
    }

    /**
     * Fetch locations with specified attributes.
     */
    private async getLocations(): Promise<Partial<ILocation>[]>
    {
        return LocationManagementServiceImpl.getInstance().fetchSpecifiedFields(
            ReviewConstants.PLACE_ID,
            ReviewConstants.LOCATION_ID
        );
    }

    /**
     * Extracts unique places with placeId and locationId from locations.
     */
    private getUniquePlaces(locations: Partial<ILocation>[]): IUniquePlaces[]
    {
        const uniquePlaces: IUniquePlaces[] = [];

        for (const location of locations)
        {
            if (location.place_id && location.location_id)
            {
                uniquePlaces.push({
                    placeId: location.place_id as string,
                    locationId: location.location_id as string
                });
            }
        }

        return uniquePlaces;
    }

    /**
     * Fetch and process reviews for a specific place and location.
     */
    private async fetchAndProcessReviews(placeId: string, locationId: string): Promise<IReview[]>
    {
        const response: PlaceDetailsResponse = await this.fetchPlaceDetails(placeId);
        const placeDetails: Partial<Place> = response.data.result;

        if (!placeDetails.reviews)
        {
            logger.info(`No reviews found for place_id: ${placeId}`);

            return [];
        }

        return await this.processReviews(placeDetails.reviews, locationId);
    }

    /**
     * Fetch place details from Google Places API.
     */
    private async fetchPlaceDetails(placeId: string): Promise<PlaceDetailsResponse>
    {
        try
        {
            return GooglePlacesManager.getInstance().googleReviewConfig.placeDetails({
                params: {
                    place_id: placeId,
                    fields: [ReviewConstants.REVIEWS],
                    key: process.env.GOOGLE_PLACES_API_KEY || Config.getInstance().reviewsConfig.apiKey
                }
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch place details for place_id: ${placeId}. ${error.message}`);
        }
    }

    /**
     * Process and validate reviews, fetch user information, and prepare for database insertion.
     */
    private async processReviews(reviews: any[], locationId: string): Promise<IReview[]>
    {
        const reviewsList: IReview[] = [];
        const errors: string[] = [];

        for (const review of reviews)
        {
            const validationResult: ValidationResult = ReviewDataValidator.validateGoogleReviewsRequestBody(review);

            if (validationResult.error)
            {
                errors.push(validationResult.error.message);
                continue;
            }

            const googleId: string = this.extractGoogleId(validationResult.value.author_url);
            const user: IUser = await this.fetchUserByGoogleId(googleId);

            reviewsList.push({
                user_id: user.user_id,
                location_id: locationId,
                comment: review.text,
                is_paid: false
            });
        }

        if (errors.length > 0)
        {
            throw new ValidationError(ValidationError.INPUT, errors.join(", "));
        }

        return reviewsList;
    }

    /**
     * Extract Google ID from author URL.
     */
    private extractGoogleId(authorUrl: string): string
    {
        return authorUrl.split(ReviewConstants.SEPARATOR).at(-2) as string;
    }

    /**
     * Fetch a user by Google ID.
     */
    private async fetchUserByGoogleId(googleId: string): Promise<IUser>
    {
        let user: IUser;

        try
        {
            user = await UserManagementServiceImpl.getInstance().fetchByGoogleId(googleId);
        }
        catch (error)
        {
            throw error;
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with google id ${googleId} does not exist`);
        }

        return user;
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param review
     */
    public validateOutput(review: IReview | IReview[]): IReview | IReview[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(review):
                outputValidation = ReviewDataValidator.outputArrayValidate(<Array<IReview>>review);
                break;
            default:
                outputValidation = ReviewDataValidator.outputValidate(review);
                break;
        }

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
