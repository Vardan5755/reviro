import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import {
    PartnerAccessControlServiceImpl
} from "@common/partner/impl/PartnerAccessControlServiceImpl";
import {
    PartnerAccessControlService
} from "@common/partner/PartnerAccessControlService";
import Item from "@config/db/models/Item";
import Partner from "@config/db/models/Partner";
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
    IFlattenedInventoryItem,
    IItem,
    IItemFetchParams,
    ItemValidation,
    ItemValidationTypes
} from "@modules/fulfillment-service/services/item/io/IItem";
import {
    ItemDataValidator
} from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Op } from "sequelize";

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
    public async fetchAll(params: IItemFetchParams, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IFlattenedInventoryItem>>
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

        let items: IPaginatedResult<IItem>;

        try
        {
            items = await PaginationUtils.paginate<Item, Item>(Item, paginationParams, {
                where: filters, ...options,
                include: [
                    {
                        model: Partner,
                        through: {
                            as: "partner_items",
                            attributes: ["current_stock"]
                        },
                        include: [Region],
                        where: this.partnerAccessControlService.buildMultiPartnerWhere(service_data.verified_user, params.partner_id ? { partner_id: params.partner_id } : undefined),
                        required: true
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all items with error: ${error.message}`);
        }

        items.data = items.data.flatMap((item: IItem): IFlattenedInventoryItem [] =>
        {
            return item.partners.map((partner: IPartner): IFlattenedInventoryItem =>
            {
                const { partner_item, region, ...partnerInfo } = partner;

                return {
                    ...item,
                    partner: {
                        ...partnerInfo,
                        region
                    },
                    current_stock: partner_item ? Number(partner_item.current_stock) : 0,
                    is_out_of_stock: partner_item ? Number(partner_item.current_stock) < Number(item.threshold_quantity) : false
                };
            });
        });

        return <IPaginatedResult<IFlattenedInventoryItem>> this.validateOutput(items, ItemValidationTypes.INVENTORY);
    };

    /**
     * Fetches inventory's by ids.
     *
     * @returns An array of all items.
     * @throws ServerError if item retrieval fails.
     */
    public async fetchInventoryByIds(params: IItemFetchParams, options: FindOptions = {}, service_data: IServiceData): Promise<IFlattenedInventoryItem>
    {
        const { ids } = params;

        if (ids.length === 0)
        {
            return {} as IFlattenedInventoryItem;
        }

        let items: Item[];

        try
        {
            items = await Item.findAll({
                where: {
                    item_id: { [Op.in]: ids }
                },
                include: [
                    {
                        model: Partner,
                        through: {
                            as: "partner_item",
                            attributes: ["current_stock"]
                        },
                        include: [Region],
                        where: this.partnerAccessControlService.buildMultiPartnerWhere(service_data.verified_user),
                        required: true
                    }
                ],
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all items with error: ${error.message}`);
        }

        let plainItems: IItem[] = [];

        for (const item of items)
        {
            plainItems.push(item.toJSON<IItem>());
        }

        plainItems = plainItems.flatMap((item: IItem): IFlattenedInventoryItem [] =>
        {
            return item.partners.map((partner: IPartner): IFlattenedInventoryItem =>
            {
                const { partner_item, region, ...partnerInfo } = partner;

                return {
                    ...item,
                    partner: {
                        ...partnerInfo,
                        region
                    },
                    current_stock: partner_item ? Number(partner_item.current_stock) : 0,
                    is_out_of_stock: partner_item ? Number(partner_item.current_stock) < Number(item.threshold_quantity) : false
                };
            });
        });

        return <IFlattenedInventoryItem> this.validateOutput(plainItems, ItemValidationTypes.INVENTORIES_PLAIN);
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
            [ItemValidationTypes.INVENTORY]: ItemDataValidator.outputPaginatedInventoryValidate,
            [ItemValidationTypes.INVENTORIES_PLAIN]: ItemDataValidator.outputPlainInventoryValidate,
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
