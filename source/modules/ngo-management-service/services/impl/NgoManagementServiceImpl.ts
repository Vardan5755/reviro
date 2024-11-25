import { ValidationTypes } from "@common/io/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Ngo from "../../../../config/db/models/Ngo";
import { INgo } from "../io/INgo";
import { NgoManagementService } from "../NgoManagementService";
import { NgoDataValidator } from "../validator/NgoDataValidator";

/**
 * Service class for managing ngos.
 */
export class NgoManagementServiceImpl implements NgoManagementService
{
    private static instance: NgoManagementServiceImpl;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of NgoManagementRouter.
     *
     * @returns The singleton instance of NgoManagementRouter.
     */
    public static getInstance(): NgoManagementService
    {
        if (!NgoManagementServiceImpl.instance)
        {
            NgoManagementServiceImpl.instance = new NgoManagementServiceImpl(Enforce);
        }

        return NgoManagementServiceImpl.instance;
    }

    /**
     * Creates a new ngo.
     *
     * @param body - The request body containing ngo data.
     * @returns The created ngo.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo creation fails.
     */
    public async create(body: {}): Promise<INgo>
    {
        const validation: ValidationResult = NgoDataValidator.validateCreateNgoRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let ngo: Ngo;

        try
        {
            ngo = await Ngo.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create ngo with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <INgo> this.validateOutput(ngo.dataValues);
    };

    /**
     * Deletes a ngo by ID.
     *
     * @param body - The request body containing ngo ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = NgoDataValidator.validateDeleteNgoRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number | null;

        try
        {
            deleteCount = await Ngo.destroy({ where: { ngo_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete ngo with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a ngo.
     *
     * @param body - The request body containing ngo data.
     * @returns The updated ngo.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo update fails.
     */
    public async update(body: {}): Promise<INgo>
    {
        const validation: ValidationResult = NgoDataValidator.validateUpdateNgoRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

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

        return <INgo> this.validateOutput(updatedNgo.dataValues);
    }

    /**
     * Gets a ngo by ID.
     *
     * @param body - The request body containing ngo ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchById(body: {}): Promise<INgo>
    {
        const validation: ValidationResult = NgoDataValidator.validateGetNgoByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let ngo: Ngo;

        try
        {
            ngo = await Ngo.findOne({ where: { ngo_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by id with error:  ${error.message}`);
        }

        if (!ngo)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with ID ${validation.value.id} does not exist`);
        }

        return <INgo> this.validateOutput(ngo.dataValues);
    }

    /**
     * Gets a ngo by company ID.
     *
     * @param body - The request body containing company ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchByCompanyId(body: {}): Promise<INgo[]>
    {
        const validation: ValidationResult = NgoDataValidator.validateGetNgoByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let ngos: Ngo[];

        try
        {
            ngos = await Ngo.findAll({ where: { company_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by company id with error:  ${error.message}`);
        }

        if (!ngos.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with company id ${validation.value.id} does not exist`);
        }

        const plainNgos: INgo[] = [];

        for (const ngo of ngos)
        {
            plainNgos.push(ngo.get({ plain: true }));
        }

        return <Array<INgo>> this.validateOutput(plainNgos, ValidationTypes.ALL);
    };

    /**
     * Gets a ngo by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The ngo with the ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if ngo retrieval fails.
     */
    public async fetchByLocationId(body: {}): Promise<INgo[]>
    {
        const validation: ValidationResult = NgoDataValidator.validateGetNgoByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let ngos: Ngo[];

        try
        {
            ngos = await Ngo.findAll({ where: { location_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get ngo by location id with error:  ${error.message}`);
        }

        if (!ngos.length)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Ngo with location id ${validation.value.id} does not exist`);
        }

        const plainNgos: INgo[] = [];

        for (const ngo of ngos)
        {
            plainNgos.push(ngo.get({ plain: true }));
        }

        return <Array<INgo>> this.validateOutput(plainNgos, ValidationTypes.ALL);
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

        let ngos: IPaginatedResult<Ngo>;

        try
        {
            ngos = await PaginationUtils.paginate(Ngo, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all ngos with error:  ${error.message}`);
        }

        const plainNgos: INgo[] = [];

        for (const ngo of ngos.data)
        {
            plainNgos.push(ngo.toJSON<INgo>());
        }

        return <IPaginatedResult<INgo>> this.validateOutput({
            data: plainNgos,
            pages: ngos.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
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
