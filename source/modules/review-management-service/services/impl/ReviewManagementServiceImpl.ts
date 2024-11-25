import { ValidationTypes } from "@common/io/ResponseTypes";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { PlaceDetailsResponse } from "@googlemaps/google-maps-services-js";
import {
    Place,
    PlaceReview
} from "@googlemaps/google-maps-services-js/src/common";
import {
    CompanyManagementServiceImpl
} from "@modules/company-management-service/services/impl/CompanyManagementServiceImpl";
import {
    LocationManagementServiceImpl
} from "@modules/location-management-service/services/impl/LocationManagementServiceImpl";
import {
    ReviewerConstants
} from "@modules/user-management-service/services/io/ReviewerConstants";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import {
    IPaginatedResult,
    PaginationParams
} from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import crypto from "crypto";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Transaction } from "sequelize";
import Review from "../../../../config/db/models/Review";
import Config from "../../../../config/system-config/Config";
import {
    ILocation
} from "../../../location-management-service/services/io/ILocation";
import {
    IReviewer
} from "../../../user-management-service/services/io/IReviewer";
import { IReview, IUniquePlaces } from "../io/IReview";
import { ReviewConstants } from "../io/ReviewConstants";
import { ReviewManagementService } from "../ReviewManagementService";
import { ReviewDataValidator } from "../validator/ReviewDataValidator";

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
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewManagementRouter.getInstance() instead of new.");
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
        const validation: ValidationResult = ReviewDataValidator.validateCreateRequestBody(body);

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
     * @param options - The options to apply to the query.
     * @returns The created review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review creation fails.
     */
    private async bulkInsertReviews(body: {}[], options: FindOptions = {}): Promise<IReview[]>
    {
        const validation: ValidationResult = ReviewDataValidator.validateBulkInsertReviewsRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviews: Review[];

        try
        {
            reviews = await Review.bulkCreate(validation.value, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to bulk insert review with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        const plainReviews: IReview[] = [];

        for (const review of reviews)
        {
            plainReviews.push(review.get({ plain: true }));
        }

        return <IReview[]> this.validateOutput(plainReviews, ValidationTypes.ALL);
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
        const validation: ValidationResult = ReviewDataValidator.validateDeleteRequestBody(body);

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
        const validation: ValidationResult = ReviewDataValidator.validateUpdateRequestBody(body);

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
        const validation: ValidationResult = ReviewDataValidator.validateFetchByIdRequestBody(body);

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

        return <IReview> this.validateOutput(review.toJSON<IReview>());
    };

    /**
     * Gets all reviews.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IReview>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "review_id",
            searchFields: ["author_name"]
        });

        let reviews: IPaginatedResult<Review>;

        try
        {
            reviews = await PaginationUtils.paginate(Review, paginationParams, { where: filters });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviews with error:  ${error.message}`);
        }

        const plainReviews: IReview[] = [];

        for (const review of reviews.data)
        {
            plainReviews.push(review.toJSON<IReview>());
        }

        return <IPaginatedResult<IReview>> this.validateOutput({
            data: plainReviews,
            pages: reviews.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Gets all reviews from Google Places API and syncs them with the database.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async syncPlaceDetails(): Promise<IReview[]>
    {
        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            const [
                locations,
                reviewers,
                existingHashes
            ] = await Promise.all([
                PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<ILocation>> =>
                    LocationManagementServiceImpl.getInstance().fetchAll(params, {
                        attributes: [
                            ReviewConstants.PLACE_ID,
                            ReviewConstants.LOCATION_ID
                        ]
                    })
                ),
                PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<IReviewer>> =>
                    ReviewerManagementServiceImpl.getInstance().fetchAll(params, {
                        attributes: [
                            ReviewerConstants.REVIEWER_ID,
                            ReviewerConstants.GOOGLE_ID
                        ]
                    })
                ),
                PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<IReview>> =>
                    this.fetchAll(params, {
                        attributes: [ReviewConstants.REVIEW_HASH]
                    })
                )
            ]);

            const reviewersMap = new Map(reviewers.map((reviewer: IReviewer) => [
                reviewer.google_id,
                reviewer.reviewer_id
            ]));
            const existingReviewHashes = new Set(existingHashes.map((review: IReview) => review.review_hash));

            const uniquePlaces: IUniquePlaces[] = this.getUniquePlaces(locations);

            const reviewsList: IReview[][] = await Promise.all(uniquePlaces.map(({
                placeId,
                locationId
            }: IUniquePlaces): Promise<IReview[]> => this.fetchAndProcessReviews(reviewersMap, placeId, locationId)));

            const newReviews: IReview[] = reviewsList
                .flat()
                .filter((review: IReview): boolean => !existingReviewHashes.has(review.review_hash));

            await this.bulkInsertReviews(newReviews, { transaction });

            const companyReviewCounts = locations.reduce((acc, location) =>
            {
                const { company_id } = location;
                acc[company_id] = (acc[company_id] || 0) + newReviews.filter(review => review.location_id === location.location_id).length;

                return acc;
            }, {} as Record<number, number>);

            for (const [
                companyId,
                reviewCount
            ] of Object.entries(companyReviewCounts))
            {
                await CompanyManagementServiceImpl.getInstance().update(
                    { total_reviews: PostgresManager.getInstance().sequelize.literal(`total_reviews + ${reviewCount}`) },
                    { where: { company_id: companyId }, transaction }
                );
            }

            await transaction.commit();

            return newReviews;
        }
        catch (error)
        {
            await transaction.rollback();
            const errorMessage = `Failed to sync place details. ${error.message}`;
            logger.error(errorMessage);
            throw new ServerError(ServerError.INTERNAL, errorMessage);
        }
    }

    /**
     * Extracts unique places with placeId and locationId from locations.
     *
     * @param locations
     * @private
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
     *
     * @param reviewers
     * @param placeId
     * @param locationId
     * @private
     */
    private async fetchAndProcessReviews(reviewers: Map<string, string>, placeId: string, locationId: string): Promise<IReview[]>
    {
        const response: PlaceDetailsResponse = await this.fetchPlaceDetails(placeId);
        const placeDetails: Partial<Place> = response?.data?.result;

        if (!placeDetails?.reviews)
        {
            logger.info(`No reviews found for place_id: ${placeId}`);

            return [];
        }

        return await this.processReviews(placeDetails.reviews, reviewers, locationId);
    }

    /**
     * Fetch place details from Google Places API.
     *
     * @param placeId - The place ID.
     * @private
     */
    private async fetchPlaceDetails(placeId: string): Promise<PlaceDetailsResponse>
    {
        try
        {
            return GooglePlacesManager.getInstance().placesClient.placeDetails({
                params: {
                    place_id: placeId,
                    fields: [ReviewConstants.REVIEWS],
                    key: process.env.GOOGLE_PLACES_API_KEY || Config.getInstance().reviewsConfig.apiKey
                }
            });
        }
        catch (error)
        {
            logger.error(`Failed to fetch place details for place_id: ${placeId}. ${error.message}`);
        }
    }

    /**
     * Process and validate reviews, fetch reviewers information, and prepare for database insertion.
     *
     * @param reviews - The reviews to process.
     * @param reviewers - The reviewers to process.
     * @param location_id - The location ID.
     * @private
     */
    private async processReviews(reviews: PlaceReview[], reviewers: Map<string, string>, location_id: string): Promise<IReview[]>
    {
        const {
            errors,
            value
        } = ReviewDataValidator.validateGoogleReviewsRequestBody(reviews);

        if (errors)
        {
            logger.error(`Failed to validate google reviews. ${errors.join(", ")}. Skipping reviews.`);

            return [];
        }

        const reviewsList: IReview[] = [];

        for (const review of value)
        {
            const { author_name, author_url, time, text } = review;
            const googleId: string = this.extractGoogleId(author_url);
            const reviewer_id: string = reviewers.get(googleId);
            const review_hash: string = this.generateReviewHash(review);

            if (!reviewer_id)
            {
                logger.error(`Reviewer with google_id: ${googleId} not found. Skipping review.`);
                continue;
            }

            reviewsList.push({
                reviewer_id,
                author_url,
                author_name,
                time,
                review_hash,
                location_id,
                text,
                is_paid: false
            });
        }

        return reviewsList;
    }

    /**
     * Extract Google ID from author URL.
     *
     * @param authorUrl
     * @private
     */
    private extractGoogleId(authorUrl: string): string
    {
        return authorUrl.split(ReviewConstants.SEPARATOR).at(-2).trim();
    }

    /**
     * Generates a hash for a review.
     *
     * @param review - The review to hash.
     * @private
     */
    private generateReviewHash(review: IReview): string
    {
        const data = `${review.author_name}-${review.author_url}-${review.time}-${review.text}`;

        return crypto.createHash(ReviewConstants.SHA_256).update(data).digest(ReviewConstants.HEX);
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param review - The review to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(review: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IReview | IReview[] | IPaginatedResult<IReview>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ReviewDataValidator.outputValidate,
            [ValidationTypes.ALL]: ReviewDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: ReviewDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](review);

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
