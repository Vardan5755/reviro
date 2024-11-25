import { ValidationTypes } from "@common/io/ResponseTypes";
import Reviewer from "@config/db/models/Reviewer";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";
import {
    ReviewerManagementService
} from "@modules/user-management-service/services/reviewer/ReviewerManagementService";
import {
    ReviewerDataValidator
} from "@modules/user-management-service/services/reviewer/validator/ReviewerDataValidator";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import bcrypt from "bcrypt";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing reviewers.
 */
export class ReviewerManagementServiceImpl implements ReviewerManagementService
{
    private static instance: ReviewerManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of ReviewerManagementRouter.
     *
     * @returns The singleton instance of ReviewerManagementRouter.
     */
    public static getInstance(): ReviewerManagementService
    {
        if (!ReviewerManagementServiceImpl.instance)
        {
            ReviewerManagementServiceImpl.instance = new ReviewerManagementServiceImpl(Enforce);
        }

        return ReviewerManagementServiceImpl.instance;
    }

    /**
     * Creates a new reviewer.
     *
     * @param body - The request body containing reviewer data.
     * @returns The created reviewer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer creation fails.
     */
    public async create(body: {}): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviewer: Reviewer;

        if (validation.value.password)
        {
            validation.value.password = await bcrypt.hash(validation.value.password, 10);
        }

        try
        {
            reviewer = await Reviewer.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create reviewer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <IReviewer> this.validateOutput(reviewer.dataValues);
    };

    /**
     * Deletes a reviewer by ID.
     *
     * @param body - The request body containing reviewer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateDeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Reviewer.destroy({ where: { user_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete reviewer with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a reviewer.
     *
     * @param body - The request body containing reviewer data.
     * @returns The updated reviewer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer update fails.
     */
    public async update(body: {}): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedReviewer: Reviewer;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedReviewer]
            ] = await Reviewer.update(updatedValues, {
                where: { user_id: id },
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

        return <IReviewer> this.validateOutput(updatedReviewer.dataValues);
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
    public async fetchById(body: {}, options: FindOptions = {}): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findByPk(validation.value.id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get reviewer by id with error:  ${error.message}`);
        }

        if (!reviewer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${validation.value.id} not found.`);
        }

        return <IReviewer> this.validateOutput(reviewer.dataValues);
    };

    /**
     * Gets a reviewer by Email.
     *
     * @param body - The request body containing email.
     * @param shouldThrow
     * @returns The reviewer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateFetchReviewerByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findOne({ where: { email: validation.value.email } });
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

        return <IReviewer> this.validateOutput(reviewer.dataValues);
    };

    /**
     * Gets a reviewer by google ID.
     *
     * @param body - The request body containing google ID.
     * @param shouldThrow
     * @returns The reviewer with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if reviewer retrieval fails.
     */
    public async fetchByGoogleId(body: {}, shouldThrow: boolean = true): Promise<IReviewer>
    {
        const validation: ValidationResult = ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let reviewer: Reviewer;

        try
        {
            reviewer = await Reviewer.findOne({ where: { google_id: validation.value.google_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find reviewer with email ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!reviewer)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Reviewer with google ID ${validation.value.google_id} not found.`);
            }

            return null;
        }

        return <IReviewer> this.validateOutput(reviewer.dataValues);
    };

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

        let reviewers: IPaginatedResult<Reviewer>;

        try
        {
            reviewers = await PaginationUtils.paginate(Reviewer, paginationParams, { where: filters });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all reviewers with error:  ${error.message}`);
        }

        const plainReviewers: IReviewer[] = [];

        for (const reviewer of reviewers.data)
        {
            plainReviewers.push(reviewer.toJSON<IReviewer>());
        }

        return <IPaginatedResult<IReviewer>> this.validateOutput({
            data: plainReviewers,
            pages: reviewers.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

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
