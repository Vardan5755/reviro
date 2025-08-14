import { Constants } from "@common/io/Constants";
import { AxiosManager } from "@config/axios/AxiosManager";
import { IAxiosResponse } from "@config/axios/io/IAxiosResponse";
import ReviewTask from "@config/db/models/ReviewTask";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import {
    IGoogleIdToReviewMap,
    IPlaceResponse,
    IPLaceResult,
    IReview,
    IReviewData,
    IUniquePlace,
    IWebhookData,
    OutscraperWebhookStatuses,
    ReviewSentiment,
    ReviewSource
} from "@modules/review-service/services/io/IReview";
import { ReviewConstants } from "@modules/review-service/services/io/ReviewConstants";
import {
    OutscraperWebhookDataValidator
} from "@modules/review-service/services/validator/OutscraperWebhookDataValidator";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import { ReviewerConstants } from "@modules/user-service/services/io/ReviewerConstants";
import { ReviewerServiceImpl } from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { HashUtils } from "@utils/hash/HashUtils";
import { HttpMethods } from "@utils/http/HttpMethods";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult, IPaginationParams } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { AxiosRequestConfig, AxiosResponse } from "axios";
import { ValidationResult } from "joi";
import pino from "pino";
import { Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

const logger: pino.Logger = createLogger(module);

/**
 * Handler for review webhook command messages.
 */
export class ReviewsCommandHandler implements Consumer
{
    /**
     * The batch size for publishing reviews.
     * @private
     */
    private static readonly BATCH_SIZE: number = 500;

    /**
     * Singleton instance of the ReviewsCommandHandler class.
     * @private
     */
    private static instance: ReviewsCommandHandler;

    /**
     * Constructor for the ReviewsCommandHandler class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
    }

    /**
     * Returns the singleton instance of ReviewsCommandHandler.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): ReviewsCommandHandler
    {
        if (!ReviewsCommandHandler.instance)
        {
            ReviewsCommandHandler.instance = new ReviewsCommandHandler(channel);
        }

        return ReviewsCommandHandler.instance;
    }

    /**
     * Handles a review webhook command message.
     *
     * @param message The message.
     */
    public async handle(message: Message): Promise<void>
    {
        const messageData: {} = StringFormatter.toJson(message?.content?.toString());

        if (!messageData)
        {
            this.channel.ack(message);

            return;
        }

        const validation: ValidationResult = OutscraperWebhookDataValidator.validateWebhookResponse(messageData);

        if (validation.error)
        {
            logger.error(`ReviewsCommandHandler: Invalid message data: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        try
        {
            await this.handleWebhook(validation.value);
            this.channel.ack(message);
        }
        catch (error)
        {
            logger.error(error.message);

            if (error instanceof ValidationError)
            {
                this.channel.ack(message);

                return;
            }

            this.channel.nack(message);
        }
    }

    /**
     * Handles the webhook from the payment service.
     *
     * @param webhookData - The webhook data to handle.
     * @private
     */
    private async handleWebhook(webhookData: IWebhookData)
    {
        // TODO: Handle the case when the status is not success.
        if (webhookData.status.toLowerCase() === OutscraperWebhookStatuses.SUCCESS)
        {
            await this.requestReviews(webhookData);
        }

        await this.updateReviewTask(webhookData.id, webhookData.status);
    }

    /**
     * Requests reviews from Outscraper.
     *
     * @param webhookData - The webhook data to request reviews for.
     * @private
     * @throws ServerError if request fails.
     * @returns The void.
     */
    private async requestReviews(webhookData: IWebhookData): Promise<void>
    {
        const maxRetries = 5;
        const retryDelay = 5000;
        let processed: boolean = false;

        const options: AxiosRequestConfig = {
            method: HttpMethods.GET,
            timeout: 60000,
            validateStatus: (): boolean => true,
            headers: {
                [Constants.CONTENT_TYPE]: "application/json",
                [Constants.ACCEPT_ENCODING]: "gzip,deflate,compress",
                [Constants.X_API_KEY]: process.env.OUTSCRAPER_API_KEY
            },
            params: {
                flat: true
            }
        };

        for (let attempt = 1; attempt <= maxRetries; attempt++)
        {
            let response: AxiosResponse<IAxiosResponse>;

            try
            {
                response = await AxiosManager.getInstance().axiosClient.get(
                    `${process.env.OUTSCRAPER_REVIEWS_API}/requests/${webhookData.id}`,
                    options
                );
            }
            catch (error)
            {
                if (error.code === "ECONNABORTED") {
                    logger.warn(`Request timed out (attempt ${attempt}/${maxRetries}). Retrying...`);
                    if (attempt < maxRetries) {
                        await this.sleep(retryDelay);
                        continue;
                    }
                }
                logger.error(`Failed to fetch reviews: ${error.message}`);
                throw error;
            }

            if (!(response.data instanceof Object))
            {
                logger.error({ req: options, res: response.data }, "Outscraper: Response is not JSON");
                throw new ServerError(ServerError.INTERNAL, "response data is not json.");
            }

            const responseStatus: string = response?.data?.["status"]?.toLowerCase();

            if (responseStatus === OutscraperWebhookStatuses.PENDING)
            {
                logger.info(`Reviews still pending (attempt ${attempt}/${maxRetries}). Retrying...`);
                if (attempt < maxRetries) {
                    await this.sleep(retryDelay);
                    continue;
                }
                throw new ServerError(ServerError.INTERNAL, "Outscraper: Reviews still pending after max retries");
            }

            if (response.status !== 200 || responseStatus !== OutscraperWebhookStatuses.SUCCESS)
            {
                logger.error({ req: options, res: response.data }, "Outscraper: Fetch Reviews request failed");
                throw new ServerError(ServerError.INTERNAL, "Outscraper: Fetch Reviews request failed");
            }

            const validation: ValidationResult = OutscraperWebhookDataValidator.validateRequestReviewsResponse(response?.data);

            if (validation.error)
            {
                throw new ValidationError(ValidationError.INPUT, validation.error.message);
            }

            await this.processReviews(validation.value.data);
            processed = true;
            break;
        }

        if (!processed)
        {
            throw new ServerError(ServerError.INTERNAL, "Outscraper: Could not process reviews after max retries");
        }
    }

    /**
     * @param ms - The number of milliseconds to wait before resolving.
     * @private
     * @returns A promise that resolves after the delay.
     */

    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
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
        if (!placeResult.length)
        {
            return;
        }

        try
        {
            const [
                locations,
                reviewers,
                existingHashes
            ] = await this.fetchInitialData();

            const reviewersMap: IGoogleIdToReviewMap = this.mapReviewers(reviewers);
            const existingReviewHashes = new Set(existingHashes.map((review: IReview): string => review.review_hash));
            const uniquePlaces: Map<string, IUniquePlace> = await this.getUniquePlaces(locations);
            const placeResponses: IPlaceResponse[] = this.transformOutscraperResults(placeResult, uniquePlaces, reviewersMap);

            const newReviews: IReview[] = this.filterNewReviews(placeResponses, existingReviewHashes);

            if (newReviews.length)
            {
                await ReviewServiceImpl.getInstance().bulkInsertReviews(newReviews);

                const googleIds: string[] = [...new Set(newReviews.map(reviewer => reviewer.google_id).filter(Boolean))];

                const existingReviewers: IReviewer[] = await ReviewerServiceImpl.getInstance().fetchByGoogleIds(googleIds);

                const existingMap: Map<string, IReviewer> = new Map(existingReviewers.map(reviewer => [reviewer.google_id, reviewer]));

                const missingGoogleIds: string[]  = googleIds.filter(id => !existingMap.has(id));

                const newReviewersData = missingGoogleIds.map(google_id => {
                    const review: IReview = newReviews.find(reviewer => reviewer.google_id === google_id);
                    return {
                        reviewer_id: uuidv4(),
                        google_id,
                        location_id: review?.location_id,
                        email: review?.email,
                        first_name: review?.first_name,
                        last_name: review?.last_name
                    };
                });

                const createdReviewers: IReviewer[] = await ReviewerServiceImpl.getInstance().bulkCreate(newReviewersData);
                for (const reviewer of createdReviewers) {
                    existingMap.set(reviewer.google_id, reviewer);
                }

                newReviews.forEach(review =>
                {
                    if (review.google_id) {
                        const reviewer = existingMap.get(review.google_id);
                        if (reviewer) review.reviewer_id = reviewer.reviewer_id;
                    }
                });

                await this.butchPublishReviews(newReviews);
                await RedisCacheUtils.getInstance().invalidateCacheByPrefixes(CacheKeys.REVIEW);
            }
        }
        catch (error)
        {
            logger.error(error.message, error);
            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }

    /**
     * Transforms Outscraper results to PlaceResponse.
     *
     * @param outscraperResults - The Outscraper results to transform.
     * @param uniquePlaces - The unique place to match with the Outscraper results.
     * @param reviewersMap - The reviewers map to map Google ID to reviewer ID.
     * @returns The transformed PlaceResponse.
     * @private
     */
    private transformOutscraperResults(
        outscraperResults: Partial<IPLaceResult>[],
        uniquePlaces: Map<string, IUniquePlace>,
        reviewersMap: Map<string, { reviewer_id: string; email: string }>
    ): IPlaceResponse[]
    {
        const placeResponses: IPlaceResponse[] = [];
        const newReviewersMap = new Map<string, { reviewer_id: string; email: string }>();

        for (const placeResult of outscraperResults)
        {
            const matched: IUniquePlace = uniquePlaces.get(placeResult.place_id);

            if (!matched)
            {
                continue;
            }

            if (!placeResult?.reviews_data)
            {
                continue;
            }

            const adaptedReviews: IReview[] = (placeResult.reviews_data || []).map((review: IReviewData): IReview =>
            {
                const {
                    author_title,
                    author_link,
                    author_id,
                    review_timestamp,
                    review_text,
                    review_rating
                } = review;

                if (author_link && !author_link.includes(Constants.GOOGLE_URL))
                {
                    return;
                }

                let payable: boolean = true;
                let email: string = null;
                let reviewer_id: string = null;
                const google_id: string = author_id;

                const reviewerKey = `${google_id}_${matched.locationId}`;

                let reviewerMapping: { reviewer_id: string; email: string } = reviewersMap.get(reviewerKey);

                if (!reviewerMapping)
                {
                    reviewerMapping = newReviewersMap.get(reviewerKey);
                }

                if (reviewerMapping && reviewerMapping.reviewer_id)
                {
                    email = reviewerMapping.email;
                    reviewer_id = reviewerMapping.reviewer_id;
                }

                let source: ReviewSource = ReviewConstants.REVIRO;
                let sentiment: ReviewSentiment = ReviewConstants.GOOD;
                let first_name: string = author_title.split(ReviewConstants.SEPARATOR).at(0);
                let last_name: string = author_title.split(ReviewConstants.SEPARATOR).at(1);
                first_name = first_name ? first_name.trim() : "";
                last_name = last_name ? last_name.trim() : first_name;

                const review_hash: string = this.generateReviewHash(review);

                if (!reviewerMapping || !reviewerMapping.reviewer_id)
                {
                    reviewer_id = uuidv4();
                    newReviewersMap.set(reviewerKey, { reviewer_id, email });
                    source = ReviewConstants.GOOGLE;
                }

                if (!matched.is_heroboard_active)
                {
                    payable = false;
                }

                if (review_rating < ReviewConstants.RATING_THRESHOLD)
                {
                    sentiment = ReviewConstants.BAD;
                }

                return {
                    reviewer_id,
                    first_name,
                    last_name,
                    google_id,
                    full_address: placeResult.full_address,
                    author_url: author_link,
                    time: review_timestamp * 1000,
                    rating: review_rating,
                    review_hash,
                    location_id: matched.locationId,
                    company_id: matched.companyId,
                    email,
                    sentiment,
                    source,
                    payable,
                    text: review_text
                };
            }).filter((review: IReview): boolean => review !== undefined);

            placeResponses.push({
                rating: placeResult.rating,
                location_id: matched.locationId,
                reviews: adaptedReviews
            });
        }

        return placeResponses;
    }

    /**
     * Fetches initial data required for syncing place details.
     *
     * @param transaction
     * @private
     */
    private async fetchInitialData(transaction: Transaction = null): Promise<[ILocation[], IReviewer[], IReview[]]>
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
        return PaginationUtils.fetchAllPagesParallel((params: IPaginationParams): Promise<IPaginatedResult<ILocation>> =>
            LocationServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewConstants.PLACE_ID,
                    ReviewConstants.CUSTOMER_ID,
                    ReviewConstants.COMPANY_ID,
                    ReviewConstants.LOCATION_ID,
                    ReviewConstants.IS_HEROBOARD_ACTIVE
                ],
                transaction
            }),
            500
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
        return PaginationUtils.fetchAllPagesParallel((params: IPaginationParams): Promise<IPaginatedResult<IReviewer>> =>
            ReviewerServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewerConstants.REVIEWER_ID,
                    ReviewerConstants.GOOGLE_ID,
                    ReviewerConstants.EMAIL,
                    ReviewerConstants.LOCATION_ID
                ],
                transaction
            }),
            500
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
        return PaginationUtils.fetchAllPagesParallel((params: IPaginationParams): Promise<IPaginatedResult<IReview>> =>
            ReviewServiceImpl.getInstance().fetchAll(params, {
                attributes: [ReviewConstants.REVIEW_HASH],
                transaction
            }),
            500
        );
    }

    /**
     * Maps reviewers to a Map object.
     *
     * @param reviewers
     * @private
     */
    private mapReviewers(reviewers: IReviewer[]): IGoogleIdToReviewMap
    {
        return new Map(reviewers.map((reviewer: IReviewer): [string, {
            reviewer_id: string;
            email: string;
        }] => {
            const key = `${reviewer.google_id}_${reviewer.location_id}`;
            return [
                key,
                { reviewer_id: reviewer.reviewer_id, email: reviewer.email }
            ];
        }));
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
            if (location.place_id && location.location_id)
            {
                uniquePlaces.set(location.place_id, {
                    locationId: location.location_id,
                    companyId: location.company_id,
                    is_heroboard_active: location.is_heroboard_active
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
        const totalBatches: number = Math.ceil(reviews.length / ReviewsCommandHandler.BATCH_SIZE);


        for (let i = 0; i < totalBatches; i++)
        {
            const batch = reviews.slice(i * ReviewsCommandHandler.BATCH_SIZE, (i + 1) * ReviewsCommandHandler.BATCH_SIZE);

            try
            {
                await RabbitManager.getInstance().publish(
                    batch,
                    exchanges.metricsChangesExchange.name,
                    queues.metricsCommand.bindingKey
                );

                const reviewsToSendCertificate: IReview[] = batch.filter(
                    (review) => review.email !== null && review.source === ReviewConstants.REVIRO
                );

                for (const review of reviewsToSendCertificate)
                {
                    try
                    {
                        await RabbitManager.getInstance().publish(
                            {
                                from: process.env.FROM_MAIL,
                                to: review.email,
                                subject: SendGridTemplates[Actions.SEND_CERTIFICATE].subject,
                                data: {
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
                    catch (innerErr)
                    {
                        console.error(`❌ Failed to send certificate for review ${review.review_id}:`, innerErr);
                    }
                }
            }
            catch (err)
            {
                console.error(`❌ Failed to publish metrics batch ${i + 1}:`, err);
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

            if (reviewTask)
            {
                await reviewTask.update({ status });
            }
        }
        catch (error)
        {
            logger.error(error.message, error);

            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }
}
