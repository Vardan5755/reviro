import { Constants } from "@common/io/Constants";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { AxiosManager } from "@config/axios/AxiosManager";
import { IAxiosResponse } from "@config/axios/io/IAxiosResponse";
import Location from "@config/db/models/Location";
import Reviewer from "@config/db/models/Reviewer";
import ReviewTask from "@config/db/models/ReviewTask";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import { ReviewerConstants } from "@modules/user-service/services/io/ReviewerConstants";
import { ReviewerServiceImpl } from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import { HashUtils } from "@utils/hash/HashUtils";
import { HttpMethods } from "@utils/http/HttpMethods";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult, IPaginationParams } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { AxiosRequestConfig, AxiosResponse } from "axios";
import { ValidationResult } from "joi";
import cron from "node-cron";
import process from "node:process";
import pino from "pino";
import { FindOptions, Includeable, Op } from "sequelize";
import Review from "../../../../config/db/models/Review";
import Config from "../../../../config/system-config/Config";
import { IReview, IReviewTask, IUniquePlace } from "../io/IReview";
import { ReviewConstants } from "../io/ReviewConstants";
import { ReviewDataValidator } from "../validator/ReviewDataValidator";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing reviews.
 */
export class ReviewServiceImpl implements ReviewService
{
    /**
     * The number of seconds in fifteen minutes.
     * @private
     */
    private static readonly FIFTEEN_MINUTES_SECONDS: number = 15 * 60;

    /**
     * Indicates if the cron job has been initialized.
     * @private
     */
    private static cronJobInitialized: boolean = false;

    /**
     * Singleton instance of ReviewRouter.
     * @private
     */
    private static instance: ReviewService;

    /**
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewRouter.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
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
            ReviewServiceImpl.instance = new ReviewServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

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

        const {
            first_name,
            last_name,
            email,
            location_id,
            company_id,
            rating,
            source,
            sentiment,
            text,
            time,
            locale
        } = body;

        try
        {
            const location: ILocation = await LocationServiceImpl.getInstance().fetchById({ id: location_id }, { attributes: [
                "is_heroboard_active",
                "name"
            ] });

            const reviewBody: Partial<IReview> = {
                location_id,
                company_id,
                rating,
                source,
                text,
                sentiment
            };

            if (!time)
            {
                reviewBody.time = Date.now();
            }

            reviewBody.payable = !!location.is_heroboard_active;
            reviewBody.review_hash = HashUtils.generateHash(`${first_name} ${last_name}-${reviewBody.time}-${text}`);

            let reviewer: IReviewer = await ReviewerServiceImpl.getInstance().fetchByEmail({ email }, false);

            if (!reviewer)
            {
                reviewer = await ReviewerServiceImpl.getInstance().create({
                    google_id: null,
                    location_id,
                    email,
                    first_name,
                    last_name
                });
            }

            reviewBody.reviewer_id = reviewer.reviewer_id;
            review = await Review.create(reviewBody);

            plainReview = review.toJSON<IReview>();

            await RabbitManager.getInstance().publish([plainReview], exchanges.metricsChangesExchange.name, queues.metricsCommand.bindingKey);
            await RabbitManager.getInstance().publish({
                from: process.env.FROM_MAIL,
                to: email,
                subject: SendGridTemplates[Actions.SEND_CERTIFICATE].subject,
                data: {
                    action: Actions.SEND_CERTIFICATE,
                    first_name: first_name,
                    last_name: last_name,
                    email: email,
                    location_name: location.name,
                    review_id: review.review_id,
                    locale: locale
                }
            },
            queues.notificationCommand.exchange,
            queues.notificationCommand.bindingKey
            );
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEW);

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
    public async bulkInsertReviews(body: {}[], options: FindOptions = {}): Promise<IReview[]>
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

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEW);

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

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEW);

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

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEW);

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

        const cacheKey: string = `${CacheKeys.REVIEW}:${id}`;

        const cachedReview: IReview = await this.cacheUtils.get<IReview>(cacheKey);

        if (cachedReview)
        {
            return cachedReview;
        }

        let review: Review;

        try
        {
            review = await Review.findByPk(id, {
                include: [
                    Location,
                    {
                        model: Reviewer,
                        attributes: [
                            ReviewerConstants.EMAIL,
                            ReviewerConstants.FIRST_NAME,
                            ReviewerConstants.LAST_NAME
                        ]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get review by id with error:  ${error.message}`);
        }

        if (!review)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Review with ID ${id} not found.`);
        }

        const validatedOutput = <IReview> this.validateOutput(review.toJSON<IReview>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets all reviews by Heroboard ID.
     *
     * @param params - The request body containing Heroboard ID.
     * @param options - The options to apply to the query.
     * @param shouldThrow - Indicates if an error should be thrown if no reviews are found.
     * @returns An array of all reviews by Heroboard ID.
     * @throws ServerError if review retrieval fails.
     */
    public async fetchByHeroboardId(params: Partial<IById>, options: FindOptions = {}, shouldThrow: boolean = false): Promise<IPaginatedResult<IReview>>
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
                        attributes: [
                            "name",
                            "heroboard_name"
                        ]
                    },
                    {
                        model: Reviewer,
                        attributes: [
                            ReviewerConstants.EMAIL,
                            ReviewerConstants.FIRST_NAME,
                            ReviewerConstants.LAST_NAME
                        ]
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
                            attributes: [
                                "name",
                                "heroboard_name"
                            ]
                        },
                        {
                            model: Reviewer,
                            attributes: [
                                ReviewerConstants.EMAIL,
                                ReviewerConstants.FIRST_NAME,
                                ReviewerConstants.LAST_NAME
                            ]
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

        if (shouldThrow)
        {
            if (!reviews || reviews.pages.total_items === 0)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Reviews with Heroboard ID ${heroboard_id} not found.`);
            }
        }

        return <IPaginatedResult<IReview>> this.validateOutput(reviews, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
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
            defaultSortBy: "review_id"
        });

        let reviews: IPaginatedResult<IReview>;

        try
        {
            const reviewerInclude: Includeable = {
                model: Reviewer,
                attributes: [
                    ReviewerConstants.EMAIL,
                    ReviewerConstants.FIRST_NAME,
                    ReviewerConstants.LAST_NAME
                ]
            };

            const searchValue: string = params["search_value"];

            if (searchValue)
            {
                reviewerInclude.where = {
                    [Op.or]: [
                        {
                            [ReviewerConstants.FIRST_NAME]: {
                                [Op.iLike]: `%${searchValue}%`
                            }
                        },
                        {
                            [ReviewerConstants.LAST_NAME]: {
                                [Op.iLike]: `%${searchValue}%`
                            }
                        }
                    ]
                };
            }

            await Review.sequelize?.query("SET LOCAL statement_timeout = 0");

            reviews = await PaginationUtils.paginate<Review, IReview>(Review, paginationParams, {
                where: filters,
                include: [
                    reviewerInclude,
                    {
                        model: Location,
                        attributes: [
                            "name",
                            "heroboard_name"
                        ]
                    }
                ],
                ...options
            });

            reviews.data.sort((a, b) => b.time - a.time);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviews with error:  ${error.message}`);
        }

        return <IPaginatedResult<IReview>> this.validateOutput(reviews, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };


    /**
     * @param params - Optional parameters for pagination.
     * @param options - Sequelize FindOptions, e.g., transaction or attributes.
     * @returns A paginated result containing all reviews.
     * @throws ServerError if review retrieval fails.
     */

    public async fetchAllWithoutFilters(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IReview>> {

        const { paginationParams } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "review_id"
        });

        let reviews: IPaginatedResult<IReview>;

        try
        {
            reviews = await PaginationUtils.paginate<Review, IReview>(Review, paginationParams, {
                attributes: [ReviewConstants.REVIEW_HASH],
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch all reviews without filters: ${error.message}`);
        }

        return <IPaginatedResult<IReview>>reviews;
    }



    /**
     * Gets all reviews from Google Places API and syncs them with the database.
     *
     * @returns An array of all reviews.
     * @throws ServerError if review retrieval fails.
     */
    public async initiateFetchReviewsJob(existingLocations?: ILocation[]): Promise<void>
    {
        try
        {
            const locations: ILocation[] = await this.fetchLocations(existingLocations);
            const uniquePlaces: IUniquePlace[] = this.getUniquePlaces(locations);

            await this.fetchReviewsForPlaces(uniquePlaces);
        }
        catch (error)
        {
            const errorMessage = `Failed to sync place details. ${error.message}`;
            logger.error(errorMessage);
            throw new ServerError(ServerError.INTERNAL, errorMessage);
        }
    }

    /**
     * Fetches all locations.
     *
     * @private
     */
    private async fetchLocations(existingLocations?: ILocation[]): Promise<ILocation[]>
    {
        if (existingLocations)
        {
            return existingLocations;
        }

        return PaginationUtils.fetchAllPages((params: IPaginationParams): Promise<IPaginatedResult<ILocation>> =>
            LocationServiceImpl.getInstance().fetchAll(params, {
                attributes: [
                    ReviewConstants.PLACE_ID,
                    ReviewConstants.COMPANY_ID,
                    ReviewConstants.LOCATION_ID,
                    ReviewConstants.IS_INITIAL_FETCH
                ]
            })
        );
    }

    /**
     * Fetches reviews for all unique places.
     *
     * @param uniquePlaces - The unique places to fetch reviews for.
     * @private
     */
    private async fetchReviewsForPlaces(uniquePlaces: IUniquePlace[]): Promise<IReviewTask[]>
    {
        return Promise.all(uniquePlaces.map((uniquePlace: IUniquePlace): Promise<IReviewTask> => this.initiateOutscraperReviewsRetrieval(uniquePlace)));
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
                    companyId: location.company_id,
                    is_initial_fetch: location.is_initial_fetch
                });
            }
        }

        return uniquePlaces;
    }

    /**
     * Fetch and process reviews for a specific place and location.
     *
     * @param uniquePlace - The unique place to process.
     * @private {Promise<IPlaceResponse>}
     */
    private async initiateOutscraperReviewsRetrieval(uniquePlace: IUniquePlace): Promise<IReviewTask>
    {
        const nowInSeconds: number = Math.floor(Date.now() / 1000);
        const cutoffTimestamp: number = nowInSeconds - ReviewServiceImpl.FIFTEEN_MINUTES_SECONDS;
        const reviewsLimit: number = process.env.TEST_MODE === "true"
            ? Number(process.env.TEST_MODE_REVIEW_COUNT)
            : Number(process.env.PROD_MODE_REVIEW_COUNT_UNLIMITED);

        let response: AxiosResponse<IAxiosResponse>;

        const params: Record<string, any> = {
            query: [uniquePlace.placeId],
            reviewsLimit,
            webhook: process.env.REVIEWS_WEBHOOK_URL || Config.getInstance().reviewsConfig.reviews_callback_url,
            language: "en",
            fields: "name,full_address,rating,reviews,reviews_data,google_id,place_id,reviews_link,reviews_id,location_link",
            async: true
        };

        if (!uniquePlace.is_initial_fetch)
        {
            params.cutoff = cutoffTimestamp;
        }

        const options: AxiosRequestConfig = {
            method: HttpMethods.GET,
            timeout: 60000,
            validateStatus: (): boolean => true,
            headers: {
                [Constants.CONTENT_TYPE]: "application/json",
                [Constants.ACCEPT_ENCODING]: "gzip,deflate,compress",
                [Constants.X_API_KEY]: process.env.OUTSCRAPER_API_KEY
            },
            params
        };

        try
        {
            response = await AxiosManager.getInstance().axiosClient.get(`${process.env.OUTSCRAPER_REVIEWS_API}/maps/reviews-v3`, options);
        }
        catch (error)
        {
            logger.error(`Failed to initiate Outscraper retrieval: ${error.message}`);
            throw error;
        }

        if (!(response.data instanceof Object))
        {
            logger.error({
                req: options,
                res: response.data
            }, "Outscraper response is not json");

            throw new ServerError(ServerError.INTERNAL, "response data is not json.");
        }

        if (response.status !== 202 && response.statusText !== "ACCEPTED")
        {
            logger.error({
                req: options,
                res: response.data
            }, "Outscraper request failed");

            throw new ServerError(ServerError.INTERNAL, "Outscraper request failed");
        }

        const validation: ValidationResult = ReviewDataValidator.validateReviewTaskResponse(response.data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const reviewTask: IReviewTask = {
            location_id: uniquePlace.locationId,
            company_id: uniquePlace.companyId,
            external_task_id: validation.value.id,
            status: validation.value.status,
            results_location: validation.value.results_location
        };

        try
        {
            await ReviewTask.create(reviewTask);

            // TODO: move this to review command handler
            if (uniquePlace.is_initial_fetch)
            {
                await LocationServiceImpl.getInstance().update({
                    id: uniquePlace.locationId,
                    is_initial_fetch: false
                });
            }
        }
        catch (error)
        {
            const errMessage: string = `Failed to create review task with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        return reviewTask;
    }

    /**
     * Starts to initialize the fetch reviews job.
     */
    public async start(): Promise<void>
    {
        const disableCron: boolean = process.env.DISABLE_CRON === "true";

        if (disableCron)
        {
            return;
        }

        logger.info("🔄 Initializing ReviewService...");

        const isFirstRun: boolean = process.env.IS_FIRST_RUN === "true";

        if (isFirstRun)
        {
            try
            {
                await this.initiateFetchReviewsJob();
                logger.info("✅ Initial fetch job completed.");
            }
            catch (error)
            {
                logger.error(`❌ Error in initial fetch job: ${error.message}`);
            }
        }

        this.startCronJob();
    }

    /**
     * Starts a cron job to initialize a fetch review process every fifteen minutes.
     *
     * @private
     */
    private startCronJob(): void
    {
        if (ReviewServiceImpl.cronJobInitialized)
        {
            logger.info("⚠️ Cron job is already initialized. Skipping reinitialization.");

            return;
        }

        ReviewServiceImpl.cronJobInitialized = true;

        cron.schedule("*/15 * * * *", async () =>
        {
            logger.info("🔄 Running scheduled job: Fetching reviews...");

            try
            {
                await this.initiateFetchReviewsJob();
                logger.info("✅ Successfully fetched reviews.");
            }
            catch (error)
            {
                logger.error(`❌ Error fetching reviews: ${error.message}`);
            }
        });

        logger.info("✅ Cron job initialized. Fetching reviews every 15 minutes.");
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
