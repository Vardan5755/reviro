import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import Region from "@config/db/models/Region";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IRegion } from "@modules/region-service/services/io/IRegion";
import { RegionService } from "@modules/region-service/services/RegionService";
import { RegionDataValidator } from "@modules/region-service/services/validator/RegionDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";

/**
 * Service class for managing regions.
 */
export class RegionServiceImpl implements RegionService
{
    private static instance: RegionServiceImpl;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RegionServiceImpl.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of RegionService.
     *
     * @returns The singleton instance of RegionService.
     */
    public static getInstance(): RegionService
    {
        if (!RegionServiceImpl.instance)
        {
            RegionServiceImpl.instance = new RegionServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return RegionServiceImpl.instance;
    }

    /**
     * Creates a new region.
     *
     * @param body - The request body containing region data.
     * @returns The created region.
     * @throws ValidationError if validation fails.
     * @throws ServerError if region creation fails.
     */
    public async create(body: Partial<IRegion>): Promise<IRegion>
    {
        let region: Region;

        try
        {
            region = await Region.create(body);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create region with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REGION);

        return <IRegion> this.validateOutput(region.toJSON<IRegion>());
    };

    /**
     * Deletes a region by ID.
     *
     * @param body - The request body containing region ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if region deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number | null;

        try
        {
            deleteCount = await Region.destroy({ where: { region_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete region with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Region with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REGION);

        return { id, deleteCount };
    };

    /**
     * Updates a region.
     *
     * @param body - The request body containing region data.
     * @returns The updated region.
     * @throws ValidationError if validation fails.
     * @throws ServerError if region update fails.
     */
    public async update(body: Partial<IRegion>): Promise<IRegion>
    {
        const { id, ...updatedValues } = body;

        let updatedRegion: Region;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedRegion]
            ] = await Region.update(updatedValues, {
                where: { region_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create region with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedRegion)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Region with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.REGION);

        return <IRegion> this.validateOutput(updatedRegion.toJSON<IRegion>());
    }

    /**
     * Gets a region by ID.
     *
     * @param body - The request body containing region ID.
     * @returns The region with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if region retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<IRegion>
    {
        const { id } = body;

        const cacheKey: string = `${CacheKeys.REGION}:${id}`;

        const cachedRegion: IRegion = await this.cacheUtils.get<IRegion>(cacheKey);

        if (cachedRegion)
        {
            return cachedRegion;
        }

        let region: Region;

        try
        {
            region = await Region.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get region by id with error:  ${error.message}`);
        }

        if (!region)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Region with ID ${id} does not exist`);
        }

        const validatedOutput = <IRegion> this.validateOutput(region.toJSON<IRegion>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Gets all regions.
     *
     * @returns An array of all regions.
     * @throws ServerError if region retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IRegion>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "region_id"
        });

        let regions: IPaginatedResult<IRegion>;

        try
        {
            regions = await PaginationUtils.paginate<Region, IRegion>(Region, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all regions with error:  ${error.message}`);
        }

        return <IPaginatedResult<IRegion>> this.validateOutput(regions, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param region
     * @param type
     */
    public validateOutput(region: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IRegion | IRegion[] | IPaginatedResult<IRegion>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: RegionDataValidator.outputValidate,
            [ValidationTypes.ALL]: RegionDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: RegionDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](region);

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
