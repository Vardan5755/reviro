import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { BillingService } from "@modules/payment-service/services/billing/BillingService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Billing from "../../../../../config/db/models/Billing";
import { IBilling } from "../../io/IBilling";
import { BillingDataValidator } from "../validator/BillingDataValidator";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing billings.
 */
export class BillingServiceImpl implements BillingService
{
    /**
     * Singleton instance of BillingService.
     * @private
     */
    private static instance: BillingService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BillingService.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of BillingService.
     *
     * @returns The singleton instance of BillingService.
     */
    public static getInstance(): BillingService
    {
        if (!BillingServiceImpl.instance)
        {
            BillingServiceImpl.instance = new BillingServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return BillingServiceImpl.instance;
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
    public async create(body: Partial<IBilling>, options: FindOptions = {}): Promise<IBilling>
    {
        let billing: Billing;

        try
        {
            billing = await Billing.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create billing with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.BILLING);

        return <IBilling> this.validateOutput(billing.toJSON<IBilling>());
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
    public async update(body: Partial<IBilling>, options: FindOptions = {}): Promise<IBilling>
    {
        const { id, ...updatedValues } = body;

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

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.BILLING);

        return <IBilling> this.validateOutput(updatedData.toJSON<IBilling>());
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
    public async delete(body: Partial<IById>, options: FindOptions = {}): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number;

        try
        {
            deleteCount = await Billing.destroy({ where: { billing_id: id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create billing with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.BILLING);

        return { id, deleteCount };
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
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<IBilling>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.BILLING}:${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`;

        const cachedBilling: IBilling = await this.cacheUtils.get<IBilling>(cacheKey);

        if (cachedBilling)
        {
            return cachedBilling;
        }

        let billing: Billing;

        try
        {
            billing = await Billing.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get billing by id with error:  ${error.message}`);
        }

        if (!billing)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with ID ${id} not found.`);
        }

        const plainBilling: IBilling = billing.toJSON<IBilling>();

        await this.cacheUtils.put(cacheKey, plainBilling);

        return <IBilling> this.validateOutput(plainBilling);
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

        let billings: IPaginatedResult<IBilling>;

        try
        {
            billings = await PaginationUtils.paginate<Billing, IBilling>(Billing, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all billings with error:  ${error.message}`);
        }

        return <IPaginatedResult<IBilling>> this.validateOutput(billings, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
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
    public async fetchByLocationId(body: Partial<IById>, options: FindOptions = {}): Promise<IBilling>
    {
        const cacheKey: string = `${CacheKeys.BILLING}:location_${body.location_id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`;

        const cachedBilling: IBilling = await this.cacheUtils.get<IBilling>(cacheKey);

        if (cachedBilling)
        {
            return cachedBilling;
        }

        let billing: Billing;

        try
        {
            billing = await Billing.findOne({ where: { location_id: body.location_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get billing by location id with error:  ${error.message}`);
        }

        if (!billing)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Billing with location ID ${body.location_id} not found.`);
        }

        const plainBilling: IBilling = billing.toJSON<IBilling>();

        await this.cacheUtils.put(cacheKey, plainBilling);

        return <IBilling> this.validateOutput(plainBilling);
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
