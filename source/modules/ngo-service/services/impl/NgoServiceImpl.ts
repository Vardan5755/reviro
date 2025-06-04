import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { NgoService } from "@modules/ngo-service/services/NgoService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Ngo from "../../../../config/db/models/Ngo";
import { INgo } from "../io/INgo";
import { NgoDataValidator } from "../validator/NgoDataValidator";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing ngos.
 */
export class NgoServiceImpl implements NgoService
{
    /**
     * Singleton instance of NgoService.
     */

    private static instance: NgoServiceImpl;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoRouter.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of NgoRouter.
     *
     * @returns The singleton instance of NgoRouter.
     */
    public static getInstance(): NgoService
    {
        if (!NgoServiceImpl.instance)
        {
            NgoServiceImpl.instance = new NgoServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return NgoServiceImpl.instance;
    }

    /**
     * Creates a new ngo.
     *
     * @param body - The request body containing ngo data.
     * @returns The created ngo.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo creation fails.
     */
    public async create(body: Partial<INgo>): Promise<INgo>
    {
        let ngo: Ngo;

        try
        {
            ngo = await Ngo.create(body);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create ngo with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.NGO);

        return <INgo> this.validateOutput(ngo.toJSON<INgo>());
    };

    /**
     * Deletes a ngo by ID.
     *
     * @param body - The request body containing ngo ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number | null;

        try
        {
            deleteCount = await Ngo.destroy({ where: { ngo_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete ngo with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.NGO);

        return { id, deleteCount };
    };

    /**
     * Updates a ngo.
     *
     * @param body - The request body containing ngo data.
     * @returns The updated ngo.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo update fails.
     */
    public async update(body: Partial<INgo>): Promise<INgo>
    {
        const { id, ...updatedValues } = body;

        let updatedNgo: Ngo;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedNgo]
            ] = await Ngo.update(updatedValues, {
                where: { ngo_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create ngo with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedNgo)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.NGO);

        return <INgo> this.validateOutput(updatedNgo.toJSON<INgo>());
    }

    /**
     * Gets a ngo by ID.
     *
     * @param body - The request body containing ngo ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<INgo>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.NGO}:${id}`;

        const cachedNgo: INgo = await this.cacheUtils.get<INgo>(cacheKey);

        if (cachedNgo)
        {
            return cachedNgo;
        }

        let ngo: Ngo;

        try
        {
            ngo = await Ngo.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by id with error:  ${error.message}`);
        }

        if (!ngo)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with ID ${id} does not exist`);
        }

        const validatedOutput = <INgo> this.validateOutput(ngo.toJSON<INgo>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Gets a ngo by company ID.
     *
     * @param body - The request body containing company ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchByCompanyId(body: Partial<IById>): Promise<INgo[]>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.NGO}:company_${id}`;

        const cachedNgo: INgo[] = await this.cacheUtils.get<INgo[]>(cacheKey);

        if (cachedNgo)
        {
            return cachedNgo;
        }

        let ngos: Ngo[];

        try
        {
            ngos = await Ngo.findAll({ where: { company_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by company id with error:  ${error.message}`);
        }

        if (!ngos.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with company id ${id} does not exist`);
        }

        const plainNgos: INgo[] = [];

        for (const ngo of ngos)
        {
            plainNgos.push(ngo.toJSON<INgo>());
        }

        const validatedOutput = <Array<INgo>> this.validateOutput(plainNgos, ValidationTypes.ALL);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a ngo by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchByLocationId(body: Partial<IById>): Promise<INgo[]>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.NGO}:location_${id}`;

        const cachedNgo: INgo[] = await this.cacheUtils.get<INgo[]>(cacheKey);

        if (cachedNgo)
        {
            return cachedNgo;
        }

        let ngos: Ngo[];

        try
        {
            ngos = await Ngo.findAll({ where: { location_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by location id with error:  ${error.message}`);
        }

        if (!ngos.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with location id ${id} does not exist`);
        }

        const plainNgos: INgo[] = [];

        for (const ngo of ngos)
        {
            plainNgos.push(ngo.toJSON<INgo>());
        }

        const validatedOutput = <Array<INgo>> this.validateOutput(plainNgos, ValidationTypes.ALL);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets all ngos.
     *
     * @returns An array of all ngos.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<INgo>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "ngo_id"
        });

        let ngos: IPaginatedResult<INgo>;

        try
        {
            ngos = await PaginationUtils.paginate<Ngo, INgo>(Ngo, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all ngos with error:  ${error.message}`);
        }

        return <IPaginatedResult<INgo>> this.validateOutput(ngos, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param ngo
     * @param type
     */
    public validateOutput(ngo: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): INgo | INgo[] | IPaginatedResult<INgo>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: NgoDataValidator.outputValidate,
            [ValidationTypes.ALL]: NgoDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: NgoDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](ngo);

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
