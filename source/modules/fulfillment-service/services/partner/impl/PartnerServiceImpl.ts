import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import Partner from "@config/db/models/Partner";
import Region from "@config/db/models/Region";
import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { PartnerService } from "@modules/fulfillment-service/services/partner/PartnerService";
import { PartnerDataValidator } from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Op } from "sequelize";
import { Includeable } from "sequelize/types/model";
import { IPartner, IPartnerFetchParams, PartnerType } from "../io/IPartner";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { DbModelAliases } from "@common/io/enum/DbModelAliases";

/**
 * Service class for managing partners.
 */
export class PartnerServiceImpl implements PartnerService
{
    /**
     * Includeable for fetching partners with a region.
     *
     * @param isInternalAdmin - Flag to determine if the user is an internal admin.
     * @param alias - The alias for the includeable, either "partner" or "partners".
     * @returns The includeable object for fetching partners.
     */
    public static getPartnerIncludeable(isInternalAdmin: boolean, alias: DbModelAliases = DbModelAliases.PARTNERS): Includeable
    {
        const baseInclude: Includeable = {
            model: Partner,
            as: alias,
            include: [Region]
        };

        if (!isInternalAdmin)
        {
            baseInclude.where = {
                type: { [Op.ne]: PartnerType.ADMIN }
            };
        }

        return baseInclude;
    }

    /**
     * Singleton instance of PartnerServiceImpl.
     */
    private static instance: PartnerServiceImpl;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PartnerService.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of PartnerService.
     *
     * @returns The singleton instance of PartnerService.
     */
    public static getInstance(): PartnerService
    {
        if (!PartnerServiceImpl.instance)
        {
            PartnerServiceImpl.instance = new PartnerServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return PartnerServiceImpl.instance;
    }

    /**
     * Creates a new partner.
     *
     * @param body - The request body containing partner data.
     * @returns The created partner.
     * @throws ValidationError if validation fails.
     * @throws ServerError if partner creation fails.
     */
    public async create(body: Partial<IPartner>): Promise<IPartner>
    {
        let partner: Partner;

        try
        {
            partner = await Partner.create(body);

            await partner.reload({ include: [Region] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create partner with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER);

        return <IPartner> this.validateOutput(partner.toJSON<IPartner>());
    };

    /**
     * Deletes a partner by ID.
     *
     * @param body - The request body containing partner ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if partner deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let deleteCount: number | null;

        try
        {
            deleteCount = await Partner.destroy({ where: { partner_id: id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete partner with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Partner with ID ${id} not found.`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER);

        return { id, deleteCount };
    };

    /**
     * Updates a partner.
     *
     * @param body - The request body containing partner data.
     * @returns The updated partner.
     * @throws ValidationError if validation fails.
     * @throws ServerError if partner update fails.
     */
    public async update(body: Partial<IPartner>): Promise<IPartner>
    {
        const { id, ...updatedValues } = body;

        let updatedPartner: Partner;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedPartner]
            ] = await Partner.update(updatedValues, {
                where: { partner_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update partner with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedPartner)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Partner with ID ${id} not found.`);
        }

        await updatedPartner.reload({ include: [Region] });

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER);

        return <IPartner> this.validateOutput(updatedPartner.toJSON<IPartner>());
    }

    /**
     * Gets a partner by ID.
     *
     * @param body - The request body containing partner ID.
     * @returns The partner with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if partner retrieval fails.
     */
    public async fetchById(body: Partial<IById>): Promise<IPartner>
    {
        const { id } = body;
        const cacheKey: string = `${CacheKeys.PARTNER}:${id}`;

        const cachedPartner: IPartner = await this.cacheUtils.get<IPartner>(cacheKey);

        if (cachedPartner)
        {
            return cachedPartner;
        }

        let partner: Partner;

        try
        {
            partner = await Partner.findOne({
                where: {
                    partner_id: id,
                    type: { [Op.ne]: PartnerType.ADMIN }
                },
                include: [
                    User,
                    Region
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get partner by id with error:  ${error.message}`);
        }

        if (!partner)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Partner with ID ${id} does not exist`);
        }

        const plainPartner: IPartner = partner.toJSON<IPartner>();

        await this.cacheUtils.put(cacheKey, plainPartner);

        return <IPartner> this.validateOutput(partner.toJSON<IPartner>());
    }

    /**
     * Gets all partners.
     *
     * @returns An array of all partners.
     * @throws ServerError if partner retrieval fails.
     */
    public async fetchAll(params: IPartnerFetchParams, options: FindOptions = {}): Promise<IPaginatedResult<IPartner>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "partner_id",
            searchFields: [
                "name",
                "status",
                "type"
            ]
        });

        let partners: IPaginatedResult<IPartner>;

        try
        {
            partners = await PaginationUtils.paginate<Partner, IPartner>(Partner, paginationParams, {
                ...options,
                where: {
                    ...filters,
                    type: { [Op.ne]: PartnerType.ADMIN }
                },
                include: [
                    User,
                    {
                        model: Region,
                        where: params.iso ? { iso: params.iso } : undefined
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all partners with error:  ${error.message}`);
        }

        return <IPaginatedResult<IPartner>> this.validateOutput(partners, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param partner
     * @param type
     */
    public validateOutput(partner: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IPartner | IPartner[] | IPaginatedResult<IPartner>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: PartnerDataValidator.outputValidate,
            [ValidationTypes.ALL]: PartnerDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: PartnerDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](partner);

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
