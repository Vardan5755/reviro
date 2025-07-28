import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Item from "@config/db/models/Item";
import Partner from "@config/db/models/Partner";
import PartnerItems from "@config/db/models/PartnerItems";
import Region from "@config/db/models/Region";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { InventoryService } from "@modules/fulfillment-service/services/item/InventoryService";
import {
    IFlattenedInventoryItem,
    IItem,
    IItemFetchParams,
    IItemIdPartnerId,
    IPartnerItems,
    ItemValidation,
    ItemValidationTypes
} from "@modules/fulfillment-service/services/item/io/IItem";
import { ItemDataValidator } from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Op } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";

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
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param partnerAccessControlService - The partner access control service instance.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, partnerAccessControlService: PartnerAccessControlService, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use InventoryServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService;
        this.cacheUtils = cacheUtils;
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
            InventoryServiceImpl.instance = new InventoryServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), RedisCacheUtils.getInstance());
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
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "item_id"
        });

        let items: IPaginatedResult<IPartnerItems>;

        const { values: extractedFilters, rest: remainingFilters } = this.extractFilters<{ [key: string]: any }, string>(filters, [
            "iso",
            "language"
        ]);

        try
        {
            const searchFields: string[] = ["name"];
            const searchValue: string = params.search_value || "";

            items = await PaginationUtils.paginate<PartnerItems, IPartnerItems>(PartnerItems, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<IPartnerItems>(service_data.verified_user, remainingFilters),
                ...options,
                include: [
                    {
                        model: Item,
                        where: {
                            ...(searchValue && searchFields.length > 0
                                ? {
                                    [Op.or]: searchFields.map((field) => ({
                                        [field]: { [Op.iLike]: `%${searchValue}%` }
                                    }))
                                }
                                : {}),
                            ...(extractedFilters.language ? { language: extractedFilters.language } : {})
                        }
                    },
                    {
                        model: Partner,
                        include: [
                            {
                                model: Region,
                                required: true,
                                where: extractedFilters.iso ? { iso: extractedFilters.iso } : undefined
                            }
                        ],
                        required: true
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all items with error: ${error.message}`);
        }

        items.data = items.data.flatMap((partnerItem: IPartnerItems) =>
        {
            const { partner, current_stock, item, ...rest } = partnerItem || {};

            if (!item)
            {
                return [];
            }

            return [
                {
                    ...item,
                    ...rest,
                    partner,
                    current_stock: Number(current_stock),
                    is_out_of_stock: Number(current_stock) < Number(item.threshold_quantity)
                }
            ];
        });

        return <IPaginatedResult<IFlattenedInventoryItem>> this.validateOutput(items, ItemValidationTypes.INVENTORY);
    };

    /**
     * Fetches inventory's by ids.
     *
     * @returns An array of all items.
     * @throws ServerError if item retrieval fails.
     */
    public async fetchInventoryByIds(
        params: IItemFetchParams,
        options: FindOptions = {},
        service_data: IServiceData
    ): Promise<IFlattenedInventoryItem>
    {
        const { ids } = params;

        if (!ids.length)
        {
            return {} as IFlattenedInventoryItem;
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${ids}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.PARTNER_ITEMS);

        const cachedInventory: IFlattenedInventoryItem = await this.cacheUtils.get<IFlattenedInventoryItem>(cacheKey);

        if (cachedInventory)
        {
            return cachedInventory;
        }

        const parsed: IItemIdPartnerId[] = ids.map((id: string): IItemIdPartnerId =>
        {
            const [
                item_id,
                partner_id
            ] = id.split("::");

            return {
                item_id,
                partner_id: partner_id === "null" ? null : partner_id || null
            };
        });

        const itemIds: string[] = parsed.map((itemIdPartnerId: IItemIdPartnerId): string => itemIdPartnerId.item_id);
        const partnerIdFilters: string[] = parsed
            .filter((itemIdPartnerId: IItemIdPartnerId): boolean => itemIdPartnerId.partner_id !== null)
            .map((itemIdPartnerId: IItemIdPartnerId): string => itemIdPartnerId.partner_id);

        let items: Item[];

        try
        {
            items = await Item.findAll({
                where: {
                    item_id: { [Op.in]: itemIds }
                },
                include: [
                    {
                        model: Partner,
                        through: {
                            as: "partner_item",
                            attributes: ["current_stock"]
                        },
                        include: [Region],
                        where: partnerIdFilters.length > 0
                            ? {
                                partner_id: {
                                    [Op.in]: partnerIdFilters
                                }
                            }
                            : this.partnerAccessControlService.buildPartnerWhere(service_data.verified_user)
                    }
                ],
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(
                ServerError.INTERNAL,
                `Failed to get all items with error: ${error.message}`
            );
        }

        const plainItems: IItem[] = [];

        for (const item of items)
        {
            plainItems.push(item.toJSON<IItem>());
        }

        const flattened: IFlattenedInventoryItem[] = plainItems.flatMap((item: IItem): IFlattenedInventoryItem[] =>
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

        const requestedComboSet = new Set(
            parsed.map((itemIdPartnerId: IItemIdPartnerId): string => `${itemIdPartnerId.item_id}::${itemIdPartnerId.partner_id}`)
        );

        const finalFlattened: IFlattenedInventoryItem[] = flattened.filter((entry: IFlattenedInventoryItem): boolean =>
            requestedComboSet.has(`${entry.item_id}::${entry.partner.partner_id}`)
        );

        const validatedOutput = <IFlattenedInventoryItem> this.validateOutput(finalFlattened, ItemValidationTypes.INVENTORIES_PLAIN);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Extracts multiple keys from a filter object immutably.
     * Returns an object containing the extracted key-value pairs and the rest of the filters without those keys.
     *
     * @template T - Type of the filter object.
     * @template K - Keys to extract from the filters.
     * @param {T} filters - The filter object to extract keys from.
     * @param {K[]} keys - Array of keys to extract from the filter object.
     * @returns {{ values: Partial<Pick<T, K>>, rest: Omit<T, K> }}
     */

    private extractFilters<T extends Record<string, any>, K extends keyof T>(
        filters: T,
        keys: K[]
    ): { values: Partial<Pick<T, K>>; rest: Omit<T, K> }
    {
        const values: Partial<Pick<T, K>> = {};
        const rest = { ...filters };

        for (const key of keys)
        {
            if (key in rest)
            {
                values[key] = rest[key];
                delete rest[key];
            }
        }

        return { values, rest };
    }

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
