import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import Partner from "@config/db/models/Partner";
import Region from "@config/db/models/Region";
import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    PartnerService
} from "@modules/fulfillment-service/services/partner/PartnerService";
import {
    PartnerDataValidator
} from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import { IPartner } from "../io/IPartner";

/**
 * Service class for managing partners.
 */
export class PartnerServiceImpl implements PartnerService
{
    private static instance: PartnerServiceImpl;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PartnerService.getInstance() instead of new.");
        }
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
            PartnerServiceImpl.instance = new PartnerServiceImpl(Enforce);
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
            partner = await Partner.create({ ... body, region_id: body.region.region_id });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create partner with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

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
            throw new ServerError(ServerError.INTERNAL, `Failed to create partner with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedPartner)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Partner with ID ${id} not found.`);
        }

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
        let partner: Partner;

        try
        {
            partner = await Partner.findOne({
                where: { partner_id: id },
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

        return <IPartner> this.validateOutput(partner.toJSON<IPartner>());
    }

    /**
     * Gets all partners.
     *
     * @returns An array of all partners.
     * @throws ServerError if partner retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IPartner>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "partner_id"
        });

        let partners: IPaginatedResult<IPartner>;

        try
        {
            const findOptions: FindOptions = {
                where: filters, ...options,
                include: [
                    User,
                    Region
                ]
            };

            if (params["iso"])
            {
                findOptions.include = [
                    {
                        model: Region,
                        where: {
                            iso: params["iso"]
                        }
                    }
                ];
            }

            partners = await PaginationUtils.paginate<Partner, IPartner>(Partner, paginationParams, findOptions);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all partners with error:  ${error.message}`);
        }

        return <IPaginatedResult<IPartner>> this.validateOutput(partners, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Gets all partners by region.
     *
     * @returns An array of all partners.
     * @throws ServerError if partner retrieval fails.
     */
    public async fetchAllByRegion(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IPartner>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "partner_id"
        });

        let partners: IPaginatedResult<IPartner>;

        try
        {
            partners = await PaginationUtils.paginate<Partner, IPartner>(Partner, paginationParams, {
                where: filters, ...options,
                include: [
                    User,
                    Region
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
