import ReviewTask from "@config/db/models/ReviewTask";
import { PostgresManager } from "@config/db/PostgresManager";
import {
    SendGridTemplates
} from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import {
    IPlaceResponse,
    IPLaceResult,
    IReview,
    IReviewData,
    IUniquePlace,
    OutscraperWebhookStatuses,
    ReviewSentiment,
    ReviewSource
} from "@modules/review-service/services/io/IReview";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import {
    OutscraperWebhookService
} from "@modules/review-service/services/OutscraperWebhookService";
import {
    WebhookDataValidator
} from "@modules/review-service/services/validator/WebhookDataValidator";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    ReviewerConstants
} from "@modules/user-service/services/io/ReviewerConstants";
import {
    ReviewerServiceImpl
} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { HashUtils } from "@utils/hash/HashUtils";
import { createLogger } from "@utils/logger/Log";
import {
    IPaginatedResult,
    PaginationParams
} from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";

const logger: pino.Logger = createLogger(module);

export class OutscraperWebhookServiceImpl implements OutscraperWebhookService
{
    /**
     * The batch size for publishing reviews.
     * @private
     */
    private static readonly BATCH_SIZE: number = 500;

    /**
     * Singleton instance of OutscraperWebhookService.
     * @private
     */
    private static instance: OutscraperWebhookService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OutscraperWebhookService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of OutscraperWebhookService.
     *
     * @returns The singleton instance of OutscraperWebhookService.
     */
    public static getInstance(): OutscraperWebhookService
    {
        if (!OutscraperWebhookServiceImpl.instance)
        {
            OutscraperWebhookServiceImpl.instance = new OutscraperWebhookServiceImpl(Enforce);
        }

        return OutscraperWebhookServiceImpl.instance;
    }

    /**
     * Webhook.
     *
     * @param data - The request body containing webhook data.
     * @returns The void.
     * @throws ValidationError if validation fails.
     * @throws ServerError if webhook fails.
     */
    public async handleWebhook(data: {}): Promise<void>
    {
        logger.info(data, "Processing webhook data.");
        const validation: ValidationResult = WebhookDataValidator.validateWebhookResponse(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        // TODO: Handle the case when the status is not success.
        if (validation.value.status === OutscraperWebhookStatuses.SUCCESS)
        {
            await this.processReviews(validation.value.data);
        }

        await this.updateReviewTask(validation.value.id, validation.value.status);
    }

    /**
     * Processes reviews from the webhook data.
     *
     * @returns The void.
     * @throws ServerError if processing fails.
     * @param placeResult - The place result to process.
     */
    private async processReviews(placeResult: Partial<IPLaceResult>[]): Promise<void>
    {
        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            const [
                locations,
                reviewers,
                existingHashes
            ] = await this.fetchInitialData(transaction);

            const reviewersMap: Map<string, string> = this.mapReviewers(reviewers);
            const existingReviewHashes = new Set(existingHashes.map((review: IReview): string => review.review_hash));
            const uniquePlaces: Map<string, IUniquePlace> = await this.getUniquePlaces(locations);

            const placeResponses: IPlaceResponse[] = this.transformOutscraperResults(placeResult, uniquePlaces, reviewersMap);

            const newReviews: IReview[] = this.filterNewReviews(placeResponses, existingReviewHashes);

            await ReviewServiceImpl.getInstance().bulkInsertReviews(newReviews, { transaction });

            await this.butchPublishReviews(newReviews);
            await transaction.commit();
        }
        catch (error)
        {
            logger.error(error.message, error);
            await transaction.rollback();

            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }

    /**
     * Transforms Outscraper results to PlaceResponse.
     *
     * @param outscraperResults - The Outscraper results to transform.
     * @param uniquePlaces - The unique places to match with the Outscraper results.
     * @param reviewersMap - The reviewers map to map Google ID to reviewer ID.
     * @returns The transformed PlaceResponse.
     * @private
     */
    private transformOutscraperResults(
        outscraperResults: Partial<IPLaceResult>[],
        uniquePlaces: Map<string, IUniquePlace>,
        reviewersMap: Map<string, string>
    ): IPlaceResponse[]
    {
        // TODO: Handle the case when the review has been updated.
        const placeResponses: IPlaceResponse[] = [];

        for (const placeResult of outscraperResults)
        {
            const matched: IUniquePlace = uniquePlaces.get(placeResult.place_id);

            if (!matched)
            {
                continue;
            }

            const adaptedReviews: IReview[] = (placeResult.reviews_data || []).map((review: IReviewData): IReview =>
            {
                const {
                    author_title,
                    author_link,
                    google_id,
                    review_timestamp,
                    review_text,
                    review_rating
                } = review;
                let reviewer_id: string = reviewersMap.get(google_id);
                let source: ReviewSource = ReviewConstants.REVIRO;
                let sentiment: ReviewSentiment = ReviewConstants.GOOD;
                const first_name: string = author_title.split(ReviewConstants.SEPARATOR).at(0).trim();
                const last_name: string = author_title.split(ReviewConstants.SEPARATOR).at(1).trim();
                const review_hash: string = this.generateReviewHash(review);

                if (!reviewer_id)
                {
                    reviewer_id = uuidv4();
                    source = ReviewConstants.GOOGLE;
                    reviewersMap.set(google_id, reviewer_id);
                }

                if (review_rating < ReviewConstants.RATING_THRESHOLD)
                {
                    sentiment = ReviewConstants.BAD;
                }

                return {
                    reviewer_id,
                    first_name,
                    last_name,
                    full_address: placeResult.full_address,
                    author_url: author_link,
                    time: review_timestamp * 1000,
                    rating: review_rating,
                    review_hash,
                    location_id: matched.locationId,
                    company_id: matched.companyId,
                    email: matched.customer_email,
                    sentiment,
                    source,
                    text: review_text
                };
            });

            const placeResponse: IPlaceResponse = {
                rating: placeResult.rating,
                location_id: matched.locationId,
                reviews: adaptedReviews
            };

            placeResponses.push(placeResponse);
        }

        return placeResponses;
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
     * @private
     */
    private async fetchLocations(transaction: Transaction): Promise<ILocation[]>
    {
        return PaginationUtils.fetchAllPages((params: PaginationParams): Promise<IPaginatedResult<ILocation>> =>
            LocationServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewConstants.PLACE_ID,
                    ReviewConstants.CUSTOMER_ID,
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
        return new Map(reviewers.map((reviewer: IReviewer): [string, string] => [
            reviewer.google_id,
            reviewer.reviewer_id
        ]));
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
    private async getUniquePlaces(locations: Partial<ILocation>[]): Promise<Map<string, IUniquePlace>>
    {
        const uniquePlaces: Map<string, IUniquePlace> = new Map<string, IUniquePlace>();

        for (const location of locations)
        {
            // FIXME: Optimise this to prevent n+1 queries.
            const customer: ICustomer = await CustomerServiceImpl.getInstance().fetchById({ id: location.customer_id }, { attributes: ["email"] });

            if (location.place_id && location.location_id)
            {
                uniquePlaces.set(location.place_id, {
                    locationId: location.location_id,
                    companyId: location.company_id,
                    customer_email: customer.email
                });
            }
        }

        return uniquePlaces;
    }

    /**
     * Publishes reviews to the metrics changes exchange.
     *
     * @param reviews
     */
    private async butchPublishReviews(reviews: IReview[]): Promise<void>
    {
        const { exchanges, queues } = RabbitConfig;

        const totalBatches: number = Math.ceil(reviews.length / OutscraperWebhookServiceImpl.BATCH_SIZE);

        for (let i = 0; i < totalBatches; i++)
        {
            const batch: IReview[] = reviews.slice(i * OutscraperWebhookServiceImpl.BATCH_SIZE, (i + 1) * OutscraperWebhookServiceImpl.BATCH_SIZE);
            await RabbitManager.getInstance().publish(batch, exchanges.metricsChangesExchange.name, queues.metricsCommand.bindingKey);

            for (const review of batch)
            {
                if (review.source === ReviewConstants.REVIRO)
                {
                    await RabbitManager.getInstance().publish({
                        from: process.env.FROM_MAIL,
                        to: review.email,
                        subject: SendGridTemplates[Actions.SEND_CERTIFICATE].subject,
                        data: {
                            messageId: uuidv4(),
                            action: Actions.SEND_CERTIFICATE,
                            first_name: review.first_name,
                            last_name: review.last_name,
                            company_name: review.full_address,
                            review_id: review.review_id
                        }
                    },
                    queues.notificationCommand.exchange,
                    queues.notificationCommand.bindingKey
                    );
                }
            }
        }
    }

    /**
     * Generates a hash for a review.
     *
     * @param review - The review to hash.
     * @private
     */
    private generateReviewHash(review: Partial<IReviewData>): string
    {
        const value: string = `${review.author_title}-${review.review_timestamp * 1000}-${review.review_text}`;

        return HashUtils.generateHash(value);
    }

    /**
     * Updates the review task status.
     *
     * @param external_task_id - The external task ID to update.
     * @param status - The status to update to.
     * @private
     */
    private async updateReviewTask(external_task_id: string, status: string): Promise<void>
    {
        try
        {
            const reviewTask: ReviewTask = await ReviewTask.findOne({
                where: {
                    external_task_id
                }
            });

            await reviewTask.update({ status });
        }
        catch (error)
        {
            logger.error(error.message, error);

            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
