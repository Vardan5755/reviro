import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ShippingService } from "@modules/payment-service/services/shipping/ShippingService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Shipping from "../../../../../config/db/models/Shipping";
import { IShipping } from "../../io/IShipping";
import { ShippingDataValidator } from "../validator/ShippingDataValidator";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing shippings.
 */
export class ShippingServiceImpl implements ShippingService
{
    /**
     * Singleton instance of ShippingService.
     * @private
     */
    private static instance: ShippingService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ShippingService.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of ShippingService.
     *
     * @returns The singleton instance of ShippingService.
     */
    public static getInstance(): ShippingService
    {
        if (!ShippingServiceImpl.instance)
        {
            ShippingServiceImpl.instance = new ShippingServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return ShippingServiceImpl.instance;
    }

    /**
     * create shipping.
     *
     * @param body - The request body containing shipping data.
     * @param options - The options for the query.
     * @returns The create shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async create(body: Partial<IShipping>, options: FindOptions = {}): Promise<IShipping>
    {
        let shipping: Shipping;

        try
        {
            shipping = await Shipping.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create shipping with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SHIPPING);

        return <IShipping> this.validateOutput(shipping.toJSON<IShipping>());
    };

    /**
     * update shipping.
     *
     * @param body - The request body containing shipping data.
     * @returns The update shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async update(body: Partial<IShipping>): Promise<IShipping>
    {
        const { id, ...updatedValues } = body;

        let updatedShipping: Shipping;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedShipping]
            ] = await Shipping.update(updatedValues, {
                where: { shipping_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed update shipping with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedShipping)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SHIPPING);

        return <IShipping> this.validateOutput(updatedShipping.toJSON<IShipping>());
    };

    /**
     * delete shipping.
     *
     * @param body - The request body containing shipping id.
     * @returns The delete shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number;

        try
        {
            deleteCount = await Shipping.destroy({ where: { shipping_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create shipping with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.SHIPPING);

        return { id, deleteCount };
    };

    /**
     * Gets shipping by ID.
     *
     * @param body - The request body containing location ID.
     * @returns The shipping with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if shipping retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<IShipping>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.SHIPPING}:${id}`;

        const cachedShipping: IShipping = await this.cacheUtils.get<IShipping>(cacheKey);

        if (cachedShipping)
        {
            return cachedShipping;
        }

        let shipping: Shipping;

        try
        {
            shipping = await Shipping.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get shipping by id with error:  ${error.message}`);
        }

        if (!shipping)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with ID ${id} not found.`);
        }

        const plainShipping: IShipping = shipping.toJSON<IShipping>();

        await this.cacheUtils.put(cacheKey, plainShipping);

        return <IShipping> this.validateOutput(plainShipping);
    };

    /**
     * Gets all shippings with the specified options.
     *
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchAll(params: {}, options?: {}): Promise<IPaginatedResult<IShipping>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "shipping_id"
        });

        let shippings: IPaginatedResult<IShipping>;

        try
        {
            shippings = await PaginationUtils.paginate<Shipping, IShipping>(Shipping, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all shippings with error:  ${error.message}`);
        }

        return <IPaginatedResult<IShipping>> this.validateOutput(shippings, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Gets shipping by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The shipping with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if shipping retrieval fails.
     */
    public async fetchByLocationId(body: Partial<IById>): Promise<IShipping>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.SHIPPING}:location_${id}`;

        const cachedShipping: IShipping = await this.cacheUtils.get<IShipping>(cacheKey);

        if (cachedShipping)
        {
            return cachedShipping;
        }

        let shipping: Shipping;

        try
        {
            shipping = await Shipping.findOne({ where: { location_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get shipping by location id with error:  ${error.message}`);
        }

        if (!shipping)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with location ID ${id} not found.`);
        }

        const plainShipping: IShipping = shipping.toJSON<IShipping>();

        await this.cacheUtils.put(cacheKey, plainShipping);

        return <IShipping> this.validateOutput(plainShipping);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param shipping - The billing to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(shipping: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IShipping | IShipping[] | IPaginatedResult<IShipping>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ShippingDataValidator.outputValidate,
            [ValidationTypes.ALL]: ShippingDataValidator.outputArrayValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](shipping);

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
