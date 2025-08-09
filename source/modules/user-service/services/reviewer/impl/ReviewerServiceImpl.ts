import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import Reviewer from "@config/db/models/Reviewer";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import { ReviewerService } from "@modules/user-service/services/reviewer/ReviewerService";
import { ReviewerDataValidator } from "@modules/user-service/services/reviewer/validator/ReviewerDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing reviewers.
 */
export class ReviewerServiceImpl implements ReviewerService
{
    private static instance: ReviewerService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerServiceImpl.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of ReviewerService.
     *
     * @returns The singleton instance of ReviewerService.
     */
    public static getInstance(): ReviewerService
    {
        if (!ReviewerServiceImpl.instance)
        {
            ReviewerServiceImpl.instance = new ReviewerServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return ReviewerServiceImpl.instance;
    }

    /**
     * Creates a new reviewer.
     *
     * @param body - The request body containing reviewer data.
     * @param options - The options to use when creating the reviewer.
     * @returns The created reviewer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer creation fails.
     */
    public async create(body: Partial<IReviewer>, options?: FindOptions): Promise<IReviewer>
    {
        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create reviewer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEWER);

        return <IReviewer> this.validateOutput(reviewer.toJSON<IReviewer>());
    };

    /**
     * Deletes a reviewer by ID.
     *
     * @param body - The request body containing reviewer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer deletion fails.
     */
    public async delete(body: Partial<IReviewer>): Promise<IDeleteBody>
    {
        const { id } = body;

        let deleteCount: number;

        try
        {
            deleteCount = await Reviewer.destroy({ where: { reviewer_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete reviewer with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEWER);

        return { id, deleteCount };
    };

    /**
     * Updates a reviewer.
     *
     * @param body - The request body containing reviewer data.
     * @returns The updated reviewer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer update fails.
     */
    public async update(body: Partial<IReviewer>): Promise<IReviewer>
    {
        const { id, ...updatedValues } = body;

        let updatedReviewer: Reviewer;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedReviewer]
            ] = await Reviewer.update(updatedValues, {
                where: { reviewer_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create reviewer with error:  ${error.message}`);
        }

        if (updatedCount === 0)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REVIEWER);

        return <IReviewer> this.validateOutput(updatedReviewer.toJSON<IReviewer>());
    }

    /**
     * Gets a reviewer by ID.
     *
     * @param body - The request body containing reviewer ID.
     * @param options - The options to use when finding the reviewer.
     * @returns The reviewer with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<IReviewer>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.REVIEWER);

        const cachedReviewer: IReviewer = await this.cacheUtils.get<IReviewer>(cacheKey);

        if (cachedReviewer)
        {
            return cachedReviewer;
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get reviewer by id with error:  ${error.message}`);
        }

        if (!reviewer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${id} not found.`);
        }

        const validatedOutput = <IReviewer> this.validateOutput(reviewer.toJSON<IReviewer>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a reviewer by Email.
     *
     * @param body - The request body containing email.
     * @param shouldThrow - Whether to throw an error if the reviewer is not found.
     * @param options - The options to use when finding the reviewer.
     * @returns The reviewer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true, options: FindOptions = {}): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateFetchReviewerByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${validation.value.email}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.REVIEWER);

        const cachedReviewer: IReviewer = await this.cacheUtils.get<IReviewer>(cacheKey);

        if (cachedReviewer)
        {
            return cachedReviewer;
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findOne({ where: { email: validation.value.email }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find reviewer with email ${validation.value.email}, error: ${error.message}`);
        }

        if (!reviewer)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Reviewer with email ${validation.value.email} not found.`);
            }

            return null;
        }

        const validatedOutput = <IReviewer> this.validateOutput(reviewer.toJSON<IReviewer>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a reviewer by Google ID.
     *
     * @param body - The request body containing Google ID.
     * @param shouldThrow - Whether to throw an error if the reviewer is not found.
     * @param options - The options to use when finding the reviewer.
     * @returns The reviewer with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchByGoogleId(body: {}, shouldThrow: boolean = true, options: FindOptions = {}): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${validation.value.google_id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.REVIEWER);

        const cachedReviewer: IReviewer = await this.cacheUtils.get<IReviewer>(cacheKey);

        if (cachedReviewer)
        {
            return cachedReviewer;
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findOne({ where: { google_id: validation.value.google_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find reviewer with google id ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!reviewer)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Reviewer with google ID ${validation.value.google_id} not found.`);
            }

            return null;
        }

        const validatedOutput = <IReviewer> this.validateOutput(reviewer.toJSON<IReviewer>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };


    /**
     * @param googleIds - A non-empty array of Google ID strings to search for.
     * @param options - Optional Sequelize find options to customize the query.
     * @returns A promise that resolves to an array of validated reviewer objects matching the provided Google IDs.
     * @throws ValidationError if the Google Ids parameter is not a non-empty array.
     * @throws ServerError if the database query fails.
     */

    public async fetchByGoogleIds(googleIds: string[], options: FindOptions = {}): Promise<IReviewer[]>
    {
        if (!Array.isArray(googleIds) || googleIds.length === 0)
        {
            throw new ValidationError(ValidationError.INPUT, "googleIds must be a non-empty array");
        }

        try
        {
            const reviewers: Reviewer[] = await Reviewer.findAll({
                where: { google_id: googleIds },
                ...options,
            });

            return  reviewers.map(reviewer => this.validateOutput(reviewer.toJSON<IReviewer>()) as IReviewer);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch reviewers with googleIds: [${googleIds.join(", ")}], error: ${error.message}`);
        }
    }


    /**
     * Fetches all reviewers.
     *
     * @returns An array of all reviewers.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IReviewer>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "reviewer_id",
            searchFields: ["email"]
        });

        let reviewers: IPaginatedResult<IReviewer>;

        try
        {
            reviewers = await PaginationUtils.paginate<Reviewer, IReviewer>(Reviewer, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviewers with error:  ${error.message}`);
        }

        return <IPaginatedResult<IReviewer>> this.validateOutput(reviewers, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * @param data - An array of partial reviewer objects to be created.
     * @returns A promise that resolves to an array of validated and fully populated reviewer objects.
     * @throws ServerError if the bulk creation fails for any reason.
     */

    public async bulkCreate(data: Partial<IReviewer>[]): Promise<IReviewer[]>
    {
        try
        {
            const createdReviewers: Reviewer[] = await Reviewer.bulkCreate(data, { returning: true });

            return createdReviewers.map(reviewer => this.validateOutput(reviewer.toJSON<IReviewer>()) as IReviewer);

        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to bulk create reviewers, error: ${error.message}`);
        }
    }


    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param reviewer - The reviewer to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(reviewer: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IReviewer | IReviewer[] | IPaginatedResult<IReviewer>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ReviewerDataValidator.outputValidate,
            [ValidationTypes.ALL]: ReviewerDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: ReviewerDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](reviewer);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
