import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import {
    PartnerAccessControlServiceImpl
} from "@common/partner/impl/PartnerAccessControlServiceImpl";
import {
    PartnerAccessControlService
} from "@common/partner/PartnerAccessControlService";
import Item from "@config/db/models/Item";
import Partner from "@config/db/models/Partner";
import PartnerItems from "@config/db/models/PartnerItems";
import Region from "@config/db/models/Region";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    InventoryService
} from "@modules/fulfillment-service/services/item/InventoryService";
import {
    IItem,
    IPartnerItems,
    ItemValidation,
    ItemValidationTypes
} from "@modules/fulfillment-service/services/item/io/IItem";
import {
    ItemDataValidator
} from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing items.
 */
export class InventoryServiceImpl implements InventoryService
{
    /**
     * Singleton instance of InventoryService.
     */
    private static instance: InventoryService;

    /**
     * The partner access control service instance.
     */
    private readonly partnerAccessControlService: PartnerAccessControlService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use InventoryServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = PartnerAccessControlServiceImpl.getInstance();
    }

    /**
     * Gets the singleton instance of InventoryService.
     *
     * @returns The singleton instance of InventoryService.
     */
    public static getInstance(): InventoryService
    {
        if (!InventoryServiceImpl.instance)
        {
            InventoryServiceImpl.instance = new InventoryServiceImpl(Enforce);
        }

        return InventoryServiceImpl.instance;
    }

    /**
     * Fetches all inventory's.
     *
     * @returns An array of all items.
     * @throws ServerError if item retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IPartnerItems>>
    {
        const {
            paginationParams,
            filters
        } =
            PaginationUtils.prepareFetchOptions({
                params,
                defaultSortBy: "item_id",
                searchFields: ["name"]
            });

        let items: IPaginatedResult<IPartnerItems>;

        try
        {
            items = await PaginationUtils.paginate<PartnerItems, IPartnerItems>(PartnerItems, paginationParams, {
                where: filters,
                ...options,
                include: [
                    Item,
                    { model: Partner, include: [Region] }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all items with error: ${error.message}`);
        }

        items.data = this.partnerAccessControlService.filterByPartner<IPartnerItems>(items.data, service_data.verified_user);

        items.data = items.data.map((partnerItem: IPartnerItems) =>
        {
            const { partner, current_stock, item, ...rest } = partnerItem;

            return {
                ...item,
                ...rest,
                partner,
                current_stock: partnerItem.current_stock
            };
        });

        return <IPaginatedResult<IPartnerItems>> this.validateOutput(items, ItemValidationTypes.INVENTORY);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param item - The item to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(item: {} | {}[], type: ItemValidation = ValidationTypes.SINGLE): IItem | IItem[] | IPaginatedResult<IItem>
    {
        const validationMethods: Partial<Record<ItemValidation, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ItemDataValidator.outputValidate,
            [ItemValidationTypes.INVENTORY]: ItemDataValidator.outputInventoryValidate,
            [ValidationTypes.ALL]: ItemDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: ItemDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: ItemDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](item);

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
