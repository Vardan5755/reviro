import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import Location from "@config/db/models/Location";
import Reviewer from "@config/db/models/Reviewer";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    PlaceDetailsResponse,
    PlaceReview
} from "@googlemaps/google-maps-services-js";
import { Place } from "@googlemaps/google-maps-services-js/src/common";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    ReviewerConstants
} from "@modules/user-service/services/io/ReviewerConstants";
import {
    ReviewerServiceImpl
} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { createLogger } from "@utils/logger/Log";
import {
    IPaginatedResult,
    PaginationParams
} from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import crypto from "crypto";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import Review from "../../../../config/db/models/Review";
import Config from "../../../../config/system-config/Config";
import {
    IPlaceResponse,
    IReview,
    IUniquePlace,
    ReviewSentiment,
    ReviewSource
} from "../io/IReview";
import { ReviewConstants } from "../io/ReviewConstants";
import { ReviewDataValidator } from "../validator/ReviewDataValidator";
import ISOLATION_LEVELS = Transaction.ISOLATION_LEVELS;

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing reviews.
 */
export class ReviewServiceImpl implements ReviewService
{
    /**
     * The batch size for publishing reviews.
     * @private
     */
    private readonly BATCH_SIZE: number = 500;

    /**
     * Indicates if the cron job has been initialized.
     * @private
     */
    // @ts-ignore
    private static cronJobInitialized: boolean = false;

    /**
     * Accumulated reviews to process.
     *
     * @private
     */
    private accumulatedReviews: PlaceReview[] = [];

    /**
     * The set of seen review identifiers.
     *
     * @private
     */
    private seenReviewIdentifiers: Set<string> = new Set();

    /**
     * Singleton instance of ReviewRouter.
     * @private
     */
    private static instance: ReviewService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of ReviewRouter.
     *
     * @returns The singleton instance of ReviewRouter.
     */
    public static getInstance(): ReviewService
    {
        if (!ReviewServiceImpl.instance)
        {
            ReviewServiceImpl.instance = new ReviewServiceImpl(Enforce);
        }

        // TODO: Uncomment after changing the review provider.
        // if (!ReviewServiceImpl.cronJobInitialized)
        // {
        //     ReviewServiceImpl.cronJobInitialized = true;
        //     cron.schedule("*/15 * * * *", (): void =>
        //     {
        //         const workerPath: string = process.env.NODE_ENV !== "development"
        //             ? path.resolve(__dirname, "..", "..", "..", "..", "workers", "SyncPlaceDetailsWorker.js")
        //             : path.resolve(__dirname, "..", "..", "..", "..", "workers", "SyncPlaceDetailsWorker.ts");
        //         const child: ChildProcess = fork(workerPath, [
        //             "-r",
        //             "ts-node/register"
        //         ]);
        //
        //         child.on("message", (message: Serializable): void =>
        //         {
        //             logger.info(`Child Process message: ${message}`);
        //         });
        //
        //         child.on("error", (error: Error): void =>
        //         {
        //             logger.error(`Child Process error: ${error.message}`);
        //         });
        //
        //         child.on("exit", (code: number): void =>
        //         {
        //             if (code !== 0)
        //             {
        //                 logger.error(`Child Process stopped with exit code ${code}`);
        //             }
        //         });
        //     });
        // }

        return ReviewServiceImpl.instance;
    }

    /**
     * Creates a new review.
     *
     * @param body - The request body containing review data.
     * @returns The created review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review creation fails.
     */
    public async create(body: Partial<IReview>): Promise<IReview>
    {
        const { exchanges, queues } = RabbitConfig;
        let review: Review;
        let plainReview: IReview;

        try
        {
            review = await Review.create(body);
            plainReview = review.toJSON<IReview>();
            await RabbitManager.getInstance().publish([plainReview], exchanges.metricsChangesExchange.name, queues.metricsCommand.bindingKey);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <IReview> this.validateOutput(plainReview);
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
            plainReviews.push(review.toJSON<IReview>());
        }

        return <IReview[]> this.validateOutput(plainReviews, ValidationTypes.BULK);
    };

    /**
     * Deletes a review by ID.
     *
     * @param body - The request body containing review ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;

        let deleteCount: number;

        try
        {
            deleteCount = await Review.destroy({ where: { review_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${id} not found.`);
        }

        return { id, deleteCount };
    };

    /**
     * Updates a review.
     *
     * @param body - The request body containing review data.
     * @returns The updated review.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review update fails.
     */
    public async update(body: Partial<IReview>): Promise<IReview>
    {
        const { id, ...updatedValues } = body;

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

        return <IReview> this.validateOutput(updatedReview.toJSON<IReview>());
    }

    /**
     * Gets a review by ID.
     *
     * @param body - The request body containing review ID.
     * @returns The review with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<IReview>
    {
        const { id } = body;
        let review: Review;

        try
        {
            review = await Review.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get review by id with error:  ${error.message}`);
        }

        if (!review)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${id} not found.`);
        }

        return <IReview> this.validateOutput(review.toJSON<IReview>());
    };

    /**
     * Gets all reviews by Heroboard ID.
     *
     * @param params - The request body containing Heroboard ID.
     * @param options - The options to apply to the query.
     * @returns An array of all reviews by Heroboard ID.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchByHeroboardId(params: Partial<IById>, options: FindOptions = {}): Promise<IPaginatedResult<IReview>>
    {
        const { heroboard_id } = params;
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "review_id"
        });

        let reviews: IPaginatedResult<IReview>;

        try
        {
            reviews = await PaginationUtils.paginate<Review, IReview>(Review, paginationParams, {
                where: {
                    ...filters,
                    location_id: heroboard_id
                },
                include: [
                    {
                        model: Location,
                        attributes: ["name"]
                    }
                ],
                ...options
            });

            if (!reviews || reviews.pages.total_items === 0)
            {
                reviews = await PaginationUtils.paginate<Review, IReview>(Review, paginationParams, {
                    where: filters,
                    include: [
                        {
                            model: Location,
                            where: {
                                slug: heroboard_id
                            },
                            attributes: ["name"]
                        }
                    ],
                    ...options
                });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviews with error:  ${error.message}`);
        }

        if (!reviews || reviews.pages.total_items === 0)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviews with Heroboard ID ${heroboard_id} not found.`);
        }

        return <IPaginatedResult<IReview>> this.validateOutput(reviews, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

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

        let reviews: IPaginatedResult<IReview>;

        try
        {
            reviews = await PaginationUtils.paginate<Review, IReview>(Review, paginationParams, {
                where: filters,
                ...options,
                include: [
                    {
                        model: Reviewer,
                        attributes: [ReviewerConstants.EMAIL]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviews with error:  ${error.message}`);
        }

        return <IPaginatedResult<IReview>> this.validateOutput(reviews, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Gets all reviews from Google Places API and syncs them with the database.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async syncPlaceDetails(): Promise<IReview[]>
    {
        const transaction = await PostgresManager.getInstance().sequelize.transaction({ isolationLevel: ISOLATION_LEVELS.READ_COMMITTED });

        try
        {
            const [
                locations,
                reviewers,
                existingHashes
            ] = await this.fetchInitialData(transaction);

            const reviewersMap: Map<string, string> = this.mapReviewers(reviewers);
            const existingReviewHashes = new Set(existingHashes.map((review: IReview): string => review.review_hash));
            const uniquePlaces: IUniquePlace[] = this.getUniquePlaces(locations);

            const placeResponses: IPlaceResponse[] = await this.fetchReviewsForPlaces(uniquePlaces, reviewersMap);
            const newReviews: IReview[] = this.filterNewReviews(placeResponses, existingReviewHashes);

            await this.bulkInsertReviews(newReviews, { transaction });

            await this.butchPublishReviews(newReviews);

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
     * Fetches initial data required for syncing place details.
     *
     * @param transaction
     * @private
     */
    private async fetchInitialData(transaction: Transaction): Promise<[ILocation[], IReviewer[], IReview[]]>
    {
        return Promise.all([
            this.fetchLocations(transaction),
            this.fetchReviewers(transaction),
            this.fetchExistingHashes(transaction)
        ]);
    }

    /**
     * Fetches all locations.
     *
     * @param transaction
     * @private
     */
    private async fetchLocations(transaction: Transaction): Promise<ILocation[]>
    {
        return PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<ILocation>> =>
            LocationServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewConstants.PLACE_ID,
                    ReviewConstants.COMPANY_ID,
                    ReviewConstants.LOCATION_ID
                ],
                transaction
            })
        );
    }

    /**
     * Fetches all reviewers.
     *
     * @param transaction
     * @private
     */
    private async fetchReviewers(transaction: Transaction): Promise<IReviewer[]>
    {
        return PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<IReviewer>> =>
            ReviewerServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewerConstants.REVIEWER_ID,
                    ReviewerConstants.GOOGLE_ID
                ],
                transaction
            })
        );
    }

    /**
     * Fetches all existing review hashes.
     *
     * @param transaction
     * @private
     */
    private async fetchExistingHashes(transaction: Transaction): Promise<IReview[]>
    {
        return PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<IReview>> =>
            ReviewServiceImpl.getInstance().fetchAll(params, {
                attributes: [ReviewConstants.REVIEW_HASH],
                transaction
            })
        );
    }

    /**
     * Maps reviewers to a Map object.
     *
     * @param reviewers
     * @private
     */
    private mapReviewers(reviewers: IReviewer[]): Map<string, string>
    {
        return new Map(reviewers.map(reviewer => [
            reviewer.google_id,
            reviewer.reviewer_id
        ]));
    }

    /**
     * Fetches reviews for all unique places.
     *
     * @param uniquePlaces
     * @param reviewersMap
     * @private
     */
    private async fetchReviewsForPlaces(
        uniquePlaces: IUniquePlace[],
        reviewersMap: Map<string, string>
    ): Promise<IPlaceResponse[]>
    {
        return Promise.all(uniquePlaces.map((uniquePlace: IUniquePlace): Promise<IPlaceResponse> => this.fetchAndProcessReviews(reviewersMap, uniquePlace)));
    }

    /**
     * Filters new reviews from the fetched reviews.
     *
     * @param placeResponses
     * @param existingHashes
     * @private
     */
    private filterNewReviews(placeResponses: IPlaceResponse[], existingHashes: Set<string>): IReview[]
    {
        const reviews: IReview[][] = placeResponses.map((placeResponse: IPlaceResponse): IReview[] => placeResponse?.reviews || []);

        if (!reviews.length)
        {
            return [];
        }

        const seenHashes: Set<string> = new Set<string>();

        return reviews.flat().filter((review: IReview): boolean =>
        {
            if (existingHashes.has(review.review_hash))
            {
                return false;
            }

            if (seenHashes.has(review.review_hash))
            {
                return false;
            }

            seenHashes.add(review.review_hash);

            return true;
        });
    }

    /**
     * Extracts unique places with placeId and locationId from locations.
     *
     * @param locations - The locations to extract unique places from.
     * @private
     */
    private getUniquePlaces(locations: Partial<ILocation>[]): IUniquePlace[]
    {
        const uniquePlaces: IUniquePlace[] = [];

        for (const location of locations)
        {
            if (location.place_id && location.location_id)
            {
                uniquePlaces.push({
                    placeId: location.place_id,
                    locationId: location.location_id,
                    companyId: location.company_id
                });
            }
        }

        return uniquePlaces;
    }

    /**
     * Fetch and process reviews for a specific place and location.
     *
     * @param reviewers - The reviewers to process.
     * @param uniquePlace - The unique place to process.
     * @private {Promise<IPlaceResponse>}
     */
    private async fetchAndProcessReviews(reviewers: Map<string, string>, uniquePlace: IUniquePlace): Promise<IPlaceResponse>
    {
        let placeRating: number = null;

        while (this.accumulatedReviews.length < 500)
        {
            const response: PlaceDetailsResponse = await this.fetchPlaceDetails(uniquePlace.placeId);

            if (response?.data?.result)
            {
                if (!placeRating)
                {
                    placeRating = response.data.result.rating;
                }

                const newReviews: PlaceReview[] = response.data?.result?.reviews?.filter((review: PlaceReview): boolean =>
                {
                    const identifier: string = this.generateReviewHash(review);

                    if (this.seenReviewIdentifiers.has(identifier))
                    {
                        return false;
                    }

                    this.seenReviewIdentifiers.add(identifier);

                    return true;
                });

                if (newReviews.length === 0)
                {
                    logger.info(`No more new reviews for place_id: ${uniquePlace.placeId}`);
                    break;
                }

                this.accumulatedReviews.push(...newReviews);

                if (newReviews.length < 5)
                {
                    break;
                }
            }
            else
            {
                logger.warn(`No reviews found for place_id: ${uniquePlace.placeId}`);
                break;
            }
        }

        if (this.accumulatedReviews.length <= 0)
        {
            logger.info(`No new reviews to process for place_id: ${uniquePlace.placeId}`);

            return {};
        }

        const placeDetails: Partial<Place> = {
            reviews: this.accumulatedReviews,
            rating: placeRating
        };

        logger.info(`Processed ${this.accumulatedReviews.length} reviews for place_id: ${uniquePlace.placeId}`);

        return await this.processReviews(placeDetails, reviewers, uniquePlace);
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
                    fields: [
                        ReviewConstants.REVIEWS,
                        ReviewConstants.RATING
                    ],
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
     * @param placeDetails - The place details to process.
     * @param reviewers - The reviewers to process.
     * @param uniquePlace - The unique place to process.
     * @private
     */
    private async processReviews(placeDetails: Partial<Place>, reviewers: Map<string, string>, uniquePlace: IUniquePlace): Promise<IPlaceResponse>
    {
        const {
            errors,
            value
        } = ReviewDataValidator.validateGoogleReviewsRequestBody(placeDetails);

        if (errors)
        {
            logger.error(`Failed to validate google reviews. ${errors.join(", ")}. Skipping reviews.`);

            return {};
        }

        const placeResponse: IPlaceResponse = {
            rating: value.rating,
            location_id: uniquePlace.locationId,
            reviews: []
        };

        for (const review of value.reviews)
        {
            const { author_name, author_url, time, text, rating } = review;
            const googleId: string = this.extractGoogleId(author_url);
            let reviewer_id: string = reviewers.get(googleId);
            const review_hash: string = this.generateReviewHash(review);
            let source: ReviewSource = ReviewConstants.REVIRO;
            let sentiment: ReviewSentiment = ReviewConstants.GOOD;

            if (!reviewer_id)
            {
                reviewer_id = uuidv4();
                source = ReviewConstants.GOOGLE;
            }

            if (rating < ReviewConstants.RATING_THRESHOLD)
            {
                sentiment = ReviewConstants.BAD;
            }

            placeResponse.reviews.push({
                reviewer_id,
                author_url,
                author_name,
                time: time * 1000,
                rating,
                review_hash,
                location_id: uniquePlace.locationId,
                company_id: uniquePlace.companyId,
                sentiment,
                source,
                text,
                is_paid: false
            });
        }

        return placeResponse;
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
    private generateReviewHash(review: IReview | PlaceReview): string
    {
        const data = `${review.author_name}-${review.author_url}-${review.time}-${review.text}`;

        return crypto.createHash(ReviewConstants.SHA_256).update(data).digest(ReviewConstants.HEX);
    }

    /**
     * Publishes reviews to the metrics changes exchange.
     *
     * @param reviews
     */
    private async butchPublishReviews(reviews: IReview[]): Promise<void>
    {
        const { exchanges, queues } = RabbitConfig;

        const totalBatches: number = Math.ceil(reviews.length / this.BATCH_SIZE);

        for (let i = 0; i < totalBatches; i++)
        {
            const batch: IReview[] = reviews.slice(i * this.BATCH_SIZE, (i + 1) * this.BATCH_SIZE);
            await RabbitManager.getInstance().publish(batch, exchanges.metricsChangesExchange.name, queues.metricsCommand.bindingKey);
        }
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
            [ValidationTypes.ATTRIBUTES]: ReviewDataValidator.outputAttributesValidate,
            [ValidationTypes.BULK]: ReviewDataValidator.outputBulkValidate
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
