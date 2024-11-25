import { ValidationTypes } from "@common/io/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Billing from "../../../../../config/db/models/Billing";
import { IBilling } from "../../io/IBilling";
import { BillingManagementService } from "../BillingManagementService";
import { BillingDataValidator } from "../validator/BillingDataValidator";

/**
 * Service class for managing billings.
 */
export class BillingManagementServiceImpl implements BillingManagementService
{
    /**
     * Singleton instance of BillingManagementService.
     * @private
     */
    private static instance: BillingManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BillingManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of BillingManagementService.
     *
     * @returns The singleton instance of BillingManagementService.
     */
    public static getInstance(): BillingManagementService
    {
        if (!BillingManagementServiceImpl.instance)
        {
            BillingManagementServiceImpl.instance = new BillingManagementServiceImpl(Enforce);
        }

        return BillingManagementServiceImpl.instance;
    }

    /**
     * create a billing.
     *
     * @param body - The request body containing billing data.
     * @param options - The options for the query.
     * @returns The create billing.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create billing fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<IBilling>
    {
        const validation: ValidationResult = BillingDataValidator.validateCreateBillingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let billing: Billing;

        try
        {
            billing = await Billing.create(validation.value, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create billing with error:  ${error.message}`);
        }

        return <IBilling> this.validateOutput(billing.dataValues);
    };

    /**
     * update a billing.
     *
     * @param body - The request body containing billing data.
     * @param options - The options for the query.
     * @returns The update billing.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create billing fails.
     */
    public async update(body: {}, options: FindOptions = {}): Promise<IBilling>
    {
        const validation: ValidationResult = BillingDataValidator.validateUpdateBillingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedData: Billing;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedData]
            ] = await Billing.update(updatedValues, {
                where: { billing_id: id },
                returning: true,
                individualHooks: true,
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed update billing with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedData)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with ID ${id} not found.`);
        }

        return <IBilling> this.validateOutput(updatedData.dataValues);
    };

    /**
     * delete a billing.
     *
     * @param body - The request body containing billing id.
     * @param options - The options for the query.
     * @returns The delete billing.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create billing fails.
     */
    public async delete(body: {}, options: FindOptions = {}): Promise<{
        id: string;
        deleteCount: number;
    }>
    {
        const validation: ValidationResult = BillingDataValidator.validateDeleteBillingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Billing.destroy({
                where: { billing_id: validation.value.id },
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create billing with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Gets a billing by ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The billing with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if billing retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<IBilling>
    {
        const validation: ValidationResult = BillingDataValidator.validateGetBillingByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let billing: Billing;

        try
        {
            billing = await Billing.findByPk(validation.value.id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get billing by id with error:  ${error.message}`);
        }

        if (!billing)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with ID ${validation.value.id} not found.`);
        }

        return <IBilling> this.validateOutput(billing.dataValues);
    };

    /**
     * Gets all billings with the specified options.
     *
     * @param params - The query parameters.
     * @param options - The options for the query.
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IBilling>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "billing_id",
            searchFields: ["address"]
        });

        let billings: IPaginatedResult<Billing>;

        try
        {
            billings = await PaginationUtils.paginate(Billing, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all billings with error:  ${error.message}`);
        }

        const plainBillings: IBilling[] = [];

        for (const billing of billings.data)
        {
            plainBillings.push(billing.toJSON<IBilling>());
        }

        return <IPaginatedResult<IBilling>> this.validateOutput({
            data: plainBillings,
            pages: billings.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Gets a billing by location ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The billing with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if billing retrieval fails.
     */
    public async fetchByLocationId(body: {}, options: FindOptions = {}): Promise<IBilling>
    {
        const validation: ValidationResult = BillingDataValidator.validateGetBillingByLocationIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let billing: Billing;

        try
        {
            billing = await Billing.findOne({ where: { location_id: validation.value.location_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get billing by location id with error:  ${error.message}`);
        }

        if (!billing)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with location ID ${validation.value.location_id} not found.`);
        }

        return <IBilling> this.validateOutput(billing.dataValues);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param billing - The billing to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(billing: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IBilling | IBilling[] | IPaginatedResult<IBilling>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: BillingDataValidator.outputValidate,
            [ValidationTypes.ALL]: BillingDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: BillingDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](billing);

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
