import { ValidationTypes } from "@common/io/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import Shipping from "../../../../../config/db/models/Shipping";
import { IShipping } from "../../io/IShipping";
import { ShippingManagementService } from "../ShippingManagementService";
import { ShippingDataValidator } from "../validator/ShippingDataValidator";

/**
 * Service class for managing shippings.
 */
export class ShippingManagementServiceImpl implements ShippingManagementService
{
    /**
     * Singleton instance of ShippingManagementRouter.
     * @private
     */
    private static instance: ShippingManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ShippingManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of ShippingManagementRouter.
     *
     * @returns The singleton instance of ShippingManagementRouter.
     */
    public static getInstance(): ShippingManagementService
    {
        if (!ShippingManagementServiceImpl.instance)
        {
            ShippingManagementServiceImpl.instance = new ShippingManagementServiceImpl(Enforce);
        }

        return ShippingManagementServiceImpl.instance;
    }

    /**
     * create a shipping.
     *
     * @param body - The request body containing shipping data.
     * @param options - The options for the query.
     * @returns The create shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<IShipping>
    {
        const validation: ValidationResult = ShippingDataValidator.validateCreateShippingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let shipping: Shipping;

        try
        {
            shipping = await Shipping.create(validation.value, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create shipping with error:  ${error.message}`);
        }

        return <IShipping> this.validateOutput(shipping.dataValues);
    };

    /**
     * update a shipping.
     *
     * @param body - The request body containing shipping data.
     * @returns The update shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async update(body: {}): Promise<IShipping>
    {
        const validation: ValidationResult = ShippingDataValidator.validateUpdateShippingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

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

        return <IShipping> this.validateOutput(updatedShipping.dataValues);
    };

    /**
     * delete a shipping.
     *
     * @param body - The request body containing shipping id.
     * @returns The delete shipping.
     * @throws ValidationError if validation fails.
     * @throws ServerError if create shipping fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = ShippingDataValidator.validateDeleteShippingRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Shipping.destroy({ where: { shipping_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed create shipping with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Gets a shipping by ID.
     *
     * @param body - The request body containing location ID.
     * @returns The shipping with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if shipping retrieval fails.
     */
    public async fetchById(body: {}): Promise<IShipping>
    {
        const validation: ValidationResult = ShippingDataValidator.validateGetShippingByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let shipping: Shipping;

        try
        {
            shipping = await Shipping.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get shipping by id with error:  ${error.message}`);
        }

        if (!shipping)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with ID ${validation.value.id} not found.`);
        }

        return <IShipping> this.validateOutput(shipping.dataValues);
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

        let shippings: IPaginatedResult<Shipping>;

        try
        {
            shippings = await PaginationUtils.paginate(Shipping, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all shippings with error:  ${error.message}`);
        }

        const plainShippings: IShipping[] = [];

        for (const shipping of shippings.data)
        {
            plainShippings.push(shipping.toJSON<IShipping>());
        }

        return <IPaginatedResult<IShipping>> this.validateOutput({
            data: plainShippings,
            pages: shippings.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Gets a shipping by location ID.
     *
     * @param body - The request body containing location ID.
     * @returns The shipping with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if shipping retrieval fails.
     */
    public async fetchByLocationId(body: {}): Promise<IShipping>
    {
        const validation: ValidationResult = ShippingDataValidator.validateGetShippingByLocationIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let shipping: Shipping;

        try
        {
            shipping = await Shipping.findOne({ where: { location_id: validation.value.location_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get shipping by location id with error:  ${error.message}`);
        }

        if (!shipping)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Shipping with location ID ${validation.value.location_id} not found.`);
        }

        return <IShipping> this.validateOutput(shipping.dataValues);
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
