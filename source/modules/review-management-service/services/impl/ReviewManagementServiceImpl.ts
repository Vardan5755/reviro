import { ValidationTypes } from "@common/io/ResponseTypes";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { PlaceDetailsResponse } from "@googlemaps/google-maps-services-js";
import { Place } from "@googlemaps/google-maps-services-js/src/common";
import {
    ICompanyMetrics,
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";

import {
    CompanyMetricsManagementServiceImpl
} from "@modules/company-management-service/services/metrics/impl/CompanyMetricsManagementServiceImpl";
import {
    LocationManagementServiceImpl
} from "@modules/location-management-service/services/location/impl/LocationManagementServiceImpl";
import {
    LocationMetricsManagementServiceImpl
} from "@modules/location-management-service/services/metrics/impl/LocationMetricsManagementServiceImpl";
import {
    ReviewerConstants
} from "@modules/user-management-service/services/io/ReviewerConstants";
import {
    ReviewerManagementServiceImpl
} from "@modules/user-management-service/services/reviewer/impl/ReviewerManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { MetricUtils } from "@utils/metrics/MetricUtils";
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
import { IPlaceResponse, IReview, IUniquePlaces } from "../io/IReview";
import { ReviewConstants } from "../io/ReviewConstants";
import { ReviewManagementService } from "../ReviewManagementService";
import { ReviewDataValidator } from "../validator/ReviewDataValidator";
import ISOLATION_LEVELS = Transaction.ISOLATION_LEVELS;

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
        // const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        const validation: ValidationResult = ReviewDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let review: Review;

        try
        {
            review = await Review.create(validation.value
                // , { transaction }
            );

            // TODO: Update company metrics based on review type.
            // await CompanyMetricsManagementServiceImpl.getInstance().updateOrCreate({
            //     company_id: companyId,
            //     total_reviews: 1,
            //     total_bad: 1
            // }, { transaction });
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
        const transaction = await PostgresManager.getInstance().sequelize.transaction({
            isolationLevel: ISOLATION_LEVELS.READ_COMMITTED
        });

        try
        {
            const [
                locations,
                reviewers,
                existingHashes
            ] = await this.fetchInitialData(transaction);

            const reviewersMap: Map<string, string> = this.mapReviewers(reviewers);
            const existingReviewHashes = new Set(existingHashes.map((review: IReview): string => review.review_hash));
            const uniquePlaces: IUniquePlaces[] = this.getUniquePlaces(locations);

            const placeResponses: IPlaceResponse[] = await this.fetchReviewsForPlaces(uniquePlaces, reviewersMap);
            const newReviews: IReview[] = this.filterNewReviews(placeResponses, existingReviewHashes);

            await this.bulkInsertReviews(newReviews, { transaction });

            const {
                companyMetrics,
                locationMetrics
            } = this.calculateMetricsForEntitiesDynamic(newReviews, locations);

            await this.updateCompanyMetrics(companyMetrics, transaction);
            await this.updateLocationMetrics(locationMetrics, transaction);

            await transaction.commit();

            return newReviews;
        }
        catch (error)
        {
            await transaction.rollback();
            this.handleError(`Failed to sync place details. ${error.message}`);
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
        return PaginationUtils.fetchAllPages((params: PaginationParams) =>
            LocationManagementServiceImpl.getInstance().fetchAll(params, {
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
        return PaginationUtils.fetchAllPages((params: PaginationParams) =>
            ReviewerManagementServiceImpl.getInstance().fetchAll(params, {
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
        return PaginationUtils.fetchAllPages((params: PaginationParams) =>
            ReviewManagementServiceImpl.getInstance().fetchAll(params, {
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
        uniquePlaces: IUniquePlaces[],
        reviewersMap: Map<string, string>
    ): Promise<IPlaceResponse[]>
    {
        return Promise.all(uniquePlaces.map(({
            placeId,
            locationId
        }: IUniquePlaces): Promise<IPlaceResponse> => this.fetchAndProcessReviews(reviewersMap, placeId, locationId)));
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

        return reviews.flat().filter((review: IReview): boolean => !existingHashes.has(review.review_hash));
    }

    // /**
    //  * Calculates company metrics based on the new reviews.
    //  *
    //  * @param newReviews - The new reviews to use for mapping.
    //  * @param locations - The locations to use for mapping.
    //  * @private
    //  */
    // private calculateCompanyMetrics(newReviews: IReview[], locations: ILocation[]): Record<string, Partial<ICompanyMetrics>>
    // {
    //     const locationToCompanyMap = new Map(locations.map((location: ILocation): [string, string] => [
    //         location.location_id,
    //         location.company_id
    //     ]));
    //
    //     return newReviews.reduce((metrics: Record<string, Partial<ICompanyMetrics>>, review: IReview): Record<string, Partial<ICompanyMetrics>> =>
    //     {
    //         const companyId: string = locationToCompanyMap.get(review.location_id);
    //
    //         if (!companyId)
    //         {
    //             logger.error(`No company found for location_id: ${review.location_id}`);
    //
    //             return metrics;
    //         }
    //
    //         if (!metrics[companyId])
    //         {
    //             metrics[companyId] = { total_reviews: 0, total_good: 0 };
    //         }
    //
    //         metrics[companyId].total_reviews += 1;
    //         metrics[companyId].total_good += 1;
    //
    //         return metrics;
    //     }, {} as Record<string, Partial<ICompanyMetrics>>);
    // }

    /**
     * Calculates company and location metrics dynamically based on reviews and locations.
     *
     * @param newReviews - The new reviews to use for mapping.
     * @param locations - The locations to use for mapping.
     * @returns An object containing company and location metrics.
     * @private
     */
    private calculateMetricsForEntitiesDynamic(newReviews: IReview[], locations: ILocation[]): {
        companyMetrics: Record<string, Partial<ICompanyMetrics>>;
        locationMetrics: Record<string, Partial<ILocationMetrics>>;
    }
    {
        const locationToCompanyMap = new Map(
            locations.map((location: ILocation): [string, string] => [
                location.location_id,
                location.company_id
            ])
        );

        const locationMap = new Map(
            locations.map((location: ILocation): [string, string] => [
                location.location_id,
                location.location_id
            ])
        );

        const defaultMetrics: Partial<ICompanyMetrics & ILocationMetrics> = {
            total_reviews: 0,
            total_good: 0,
            total_bad: 0
        };

        const companyMetrics: Record<string, Partial<ICompanyMetrics>> =
            MetricUtils.calculateMetrics(newReviews, locationToCompanyMap, defaultMetrics, (metrics: Partial<ICompanyMetrics & ILocationMetrics>, review: IReview): void =>
            {
                metrics.total_reviews += 1;
                metrics.total_good += 1;
                metrics.rating = ((metrics.rating ?? 0) * (metrics.total_reviews - 1) + review.rating) / metrics.total_reviews;
            });

        const locationMetrics: Record<string, Partial<ILocationMetrics>> =
            MetricUtils.calculateMetrics(newReviews, locationMap, defaultMetrics, (metrics: Partial<ICompanyMetrics & ILocationMetrics>, review: IReview): void =>
            {
                metrics.total_reviews += 1;
                metrics.total_good += 1;
                metrics.rating = ((metrics.rating ?? 0) * (metrics.total_reviews - 1) + review.rating) / metrics.total_reviews;
            });

        return { companyMetrics, locationMetrics };
    }

    /**
     * Updates company metrics based on the new reviews.
     *
     * @param companyMetrics - The company metrics to update.
     * @param transaction - The transaction to use for the update.
     * @private
     */
    private async updateCompanyMetrics(companyMetrics: Record<string, Partial<ICompanyMetrics>>, transaction: Transaction): Promise<void>
    {
        for (const [
            companyId,
            {
                total_reviews,
                total_good,
                rating
            }
        ] of Object.entries(companyMetrics))
        {
            await CompanyMetricsManagementServiceImpl.getInstance().updateOrCreate({
                company_id: companyId,
                total_reviews,
                total_good,
                rating
            }, { transaction });
        }
    }

    /**
     * Updates location metrics based on the new reviews.
     *
     * @param locationMetrics - The location metrics to update.
     * @param transaction - The transaction to use for the update.
     * @private
     */
    private async updateLocationMetrics(locationMetrics: Record<string, Partial<ILocationMetrics>>, transaction: Transaction): Promise<void>
    {
        for (const [
            locationId,
            {
                total_reviews,
                total_good,
                rating
            }
        ] of Object.entries(locationMetrics))
        {
            await LocationMetricsManagementServiceImpl.getInstance().updateOrCreate({
                location_id: locationId,
                total_reviews,
                total_good,
                rating
            }, { transaction });
        }
    }

    /**
     * Extracts unique places with placeId and locationId from locations.
     *
     * @param locations - The locations to extract unique places from.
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
                    placeId: location.place_id,
                    locationId: location.location_id
                });
            }
        }

        return uniquePlaces;
    }

    /**
     * Fetch and process reviews for a specific place and location.
     *
     * @param reviewers - The reviewers to process.
     * @param placeId - The place ID.
     * @param locationId - The location ID.
     * @private
     */
    private async fetchAndProcessReviews(reviewers: Map<string, string>, placeId: string, locationId: string): Promise<IPlaceResponse>
    {
        const response: PlaceDetailsResponse = await this.fetchPlaceDetails(placeId);
        const placeDetails: Partial<Place> = response?.data?.result;

        if (!placeDetails?.reviews)
        {
            logger.info(`No reviews found for place_id: ${placeId}`);

            return {};
        }

        return await this.processReviews(placeDetails, reviewers, locationId);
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
     * @param location_id - The location ID.
     * @private
     */
    private async processReviews(placeDetails: Partial<Place>, reviewers: Map<string, string>, location_id: string): Promise<IPlaceResponse>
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
            location_id,
            reviews: []
        };

        for (const review of value.reviews)
        {
            const { author_name, author_url, time, text, rating } = review;
            const googleId: string = this.extractGoogleId(author_url);
            const reviewer_id: string = reviewers.get(googleId);
            const review_hash: string = this.generateReviewHash(review);

            if (!reviewer_id)
            {
                logger.error(`Reviewer with google_id: ${googleId} not found. Skipping review.`);
                continue;
            }

            placeResponse.reviews.push({
                reviewer_id,
                author_url,
                author_name,
                time,
                rating,
                review_hash,
                location_id,
                type: ReviewConstants.GOOD,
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
    private generateReviewHash(review: IReview): string
    {
        const data = `${review.author_name}-${review.author_url}-${review.time}-${review.text}`;

        return crypto.createHash(ReviewConstants.SHA_256).update(data).digest(ReviewConstants.HEX);
    }

    /**
     * Handles errors by logging and throwing a ServerError.
     * @param errorMessage
     * @private
     */
    private handleError(errorMessage: string): never
    {
        logger.error(errorMessage);
        throw new ServerError(ServerError.INTERNAL, errorMessage);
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
