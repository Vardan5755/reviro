import { Constants } from "@common/io/Constants";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Item from "@config/db/models/Item";
import Partner from "@config/db/models/Partner";
import PartnerItems from "@config/db/models/PartnerItems";
import Region from "@config/db/models/Region";
import { PostgresManager } from "@config/db/PostgresManager";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IItem, IItemFetchParams } from "@modules/fulfillment-service/services/item/io/IItem";
import { ItemService } from "@modules/fulfillment-service/services/item/ItemService";
import { ItemDataValidator } from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { PartnerServiceImpl } from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { FilterUtils } from "@utils/filters/FilterUtils";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Includeable, Transaction } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { AuthUtils } from "@utils/auth/AuthUtils";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing items.
 */
export class ItemServiceImpl implements ItemService
{
    /**
     * Singleton instance of ItemService.
     */
    private static instance: ItemService;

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
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ItemServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = PartnerAccessControlServiceImpl.getInstance();
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of ItemService.
     *
     * @returns The singleton instance of ItemService.
     */
    public static getInstance(): ItemService
    {
        if (!ItemServiceImpl.instance)
        {
            ItemServiceImpl.instance = new ItemServiceImpl(Enforce, RedisCacheUtils.getInstance());
        }

        return ItemServiceImpl.instance;
    }

    /**
     * Creates a new item.
     *
     * @param body - The request body containing item data.
     * @param service_data - The service data containing user information.
     * @returns The created item.
     * @throws ValidationError if validation fails.
     * @throws ServerError if item creation fails.
     */
    public async create(body: Partial<IItem>, service_data: IServiceData): Promise<IItem>
    {
        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();
        let item: Item;

        await this.checkIfUrlIsUnique(body.heroboard_url);

        try
        {
            item = await Item.create(body, { transaction });

            const partnerItems = body.partners.map((partner: IPartner) => ({
                partner_id: partner.partner_id,
                item_id: item.item_id
            }));

            const internalPartner: Partner = await Partner.findOne({ where: { partner_id: Constants.INTERNAL_PARTNER_ID } });

            if (!internalPartner)
            {
                throw new ServerError(ServerError.INTERNAL, "Internal partner not found.");
            }

            await PartnerItems.bulkCreate([
                ...partnerItems,
                { partner_id: internalPartner.partner_id, item_id: item.item_id }
            ], { transaction });

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create item with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ITEM);
        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER_ITEMS);

        try
        {
            const isInternalAdmin: boolean = !AuthUtils.isNotInternalAdmin(service_data.verified_user);
            const includeable: Includeable = PartnerServiceImpl.getPartnerIncludeable(isInternalAdmin);

            const createdItem: Item = await Item.findByPk(item.item_id, { include: [includeable] });

            return <IItem> this.validateOutput(createdItem?.toJSON<IItem>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Create Item: Failed to get item: ${error.message}`);
        }
    };

    /**
     * Delete an item by ID.
     *
     * @param body - The request body containing item ID.
     * @param service_data - The service data containing user information.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if item deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;
        let item: Item;

        try
        {
            const isInternalAdmin: boolean = !AuthUtils.isNotInternalAdmin(service_data.verified_user);
            const partnerIncludeable: Includeable = PartnerServiceImpl.getPartnerIncludeable(isInternalAdmin);

            item = await Item.findByPk(id, { include: [partnerIncludeable] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete item with error:  ${error.message}`);
        }

        if (!item)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        const plainItem: IItem = item.toJSON<IItem>();

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<IItem>>(plainItem, service_data.verified_user);

        try
        {
            await FileUtils.deleteImage(item.template);
            await FileUtils.deleteImage(item.preview);
            await item.destroy();
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete item images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ITEM);
        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER_ITEMS);

        return { id };
    };

    /**
     * Updates an item.
     *
     * @param body - The request body containing item data.
     * @param service_data - The service data containing user information.
     * @returns The updated item.
     * @throws ValidationError if validation fails.
     * @throws ServerError if item update fails.
     */
    public async update(body: Partial<IItem>, service_data: IServiceData): Promise<IItem>
    {
        const { id, partners: incomingPartners, ...updatedValues } = body;

        const validParams: Partial<IItem> = FilterUtils.filterValidObjectValues<IItem>(updatedValues);

        let itemToUpdate: Item;

        try
        {
            const isInternalAdmin: boolean = !AuthUtils.isNotInternalAdmin(service_data.verified_user);
            const partnerIncludeable: Includeable = PartnerServiceImpl.getPartnerIncludeable(isInternalAdmin);

            itemToUpdate = await Item.findByPk(id, {
                include: [partnerIncludeable]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update item with error:  ${error.message}`);
        }

        if (!itemToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Item with ID ${id} not found.`);
        }

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<IItem>>(itemToUpdate, service_data.verified_user);

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            await itemToUpdate.update(validParams, { transaction });

            if (incomingPartners && incomingPartners.length)
            {
                const incomingPartnerIds: string[] = incomingPartners.map((partner: IPartner): string => partner.partner_id);
                const existingPartnerIds: string[] = itemToUpdate.toJSON<IItem>().partners.map((partner: IPartner): string => partner.partner_id);
                const partnersToRemove: string[] = existingPartnerIds.filter(
                    (partnerId: string): boolean => !incomingPartnerIds.includes(partnerId)
                );
                const partnersToAdd: IPartner[] = incomingPartners.filter(
                    (partner: IPartner): boolean => !existingPartnerIds.includes(partner.partner_id)
                );

                if (partnersToRemove.length > 0)
                {
                    await PartnerItems.destroy({
                        where: {
                            item_id: id,
                            partner_id: partnersToRemove
                        },
                        transaction
                    });
                }

                if (partnersToAdd.length > 0)
                {
                    const newPartnerItem = partnersToAdd.map((partner: IPartner) => ({
                        item_id: id,
                        partner_id: partner.partner_id
                    }));
                    await PartnerItems.bulkCreate(newPartnerItem, { transaction });
                }
            }

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to update item: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ITEM);
        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.PARTNER_ITEMS);

        try
        {
            const updatedItem: Item = await Item.findByPk(id, { include: [Partner] });

            return <IItem> this.validateOutput(updatedItem.toJSON<IItem>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Update item: Failed to get item: ${error.message}`);
        }
    }

    /**
     * Gets an item by ID.
     *
     * @param body - The request body containing item ID.
     * @param options - The options to use when finding the item.
     * @param service_data - The service data containing user information.
     * @returns The item with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if item retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<IItem>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.ITEM);

        const cachedItem: IItem = await this.cacheUtils.get<IItem>(cacheKey);

        if (cachedItem)
        {
            return cachedItem;
        }

        let item: Item;

        try
        {
            const isInternalAdmin: boolean = !AuthUtils.isNotInternalAdmin(service_data.verified_user);
            const partnerIncludeable: Includeable = PartnerServiceImpl.getPartnerIncludeable(isInternalAdmin);

            item = await Item.findByPk(id, {
                ...options,
                include: [partnerIncludeable]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get item by id with error:  ${error.message}`);
        }

        if (!item)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Item with ID ${id} not found.`);
        }

        const plainItem: IItem = item.toJSON<IItem>();

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<IItem>>(plainItem, service_data.verified_user);

        const validatedOutput = <IItem> this.validateOutput(plainItem, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetches all items.
     *
     * @returns An array of all items.
     * @throws ServerError if item retrieval fails.
     */
    public async fetchAll(params: IItemFetchParams, options: FindOptions = {}, service_data: IServiceData = {}): Promise<IPaginatedResult<IItem>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "item_id",
            searchFields: ["name"]
        });

        let items: IPaginatedResult<IItem>;

        try
        {
            items = await PaginationUtils.paginate<Item, IItem>(Item, paginationParams, {
                where: filters, ...options,
                include: [
                    {
                        model: Partner,
                        where: this.partnerAccessControlService.buildPartnerWhere(service_data.verified_user, params.partner_id ? { partner_id: params.partner_id } : undefined),
                        include: [Region]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all items with error:  ${error.message}`);
        }

        return <IPaginatedResult<IItem>> this.validateOutput(items, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Increments the stock of items and broadcasts the update.
     *
     * @param itemIds - The IDs of the items to increment stock for.
     * @param itemIdToThresholdQuantityMap - A map of item IDs to their threshold quantities.
     * @param partnerId - The ID of the partner.
     * @param options - The options to use when finding the items.
     */
    public async triggerStockUpdate(itemIds: string[], itemIdToThresholdQuantityMap: Map<string, number>, partnerId: string, options: FindOptions = {}): Promise<void>
    {
        try
        {
            const updatedPartnerItems: PartnerItems[] = await PartnerItems.findAll({
                where: {
                    partner_id: partnerId,
                    item_id: itemIds
                },
                attributes: [
                    "item_id",
                    "current_stock"
                ],
                ...options
            });

            SocketManager.getInstance().broadcast(SocketEvents.INVENTORY_UPDATE, {
                items: updatedPartnerItems.map((item: PartnerItems) => ({
                    item_id: item.item_id,
                    current_stock: Number(item.current_stock) || 0,
                    is_out_of_stock: Number(item.current_stock) < Number(itemIdToThresholdQuantityMap.get(item.item_id) || 0)
                }))
            });
        }
        catch (error)
        {
            const errMessage: string = `Failed to increment stock with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Checks if the URL of the item is unique.
     *
     * @param heroboard_url - The URL to check.
     * @throws ValidationError if the URL is not unique.
     */
    private async checkIfUrlIsUnique(heroboard_url: string): Promise<void>
    {
        let item: Item;

        try
        {
            item = await Item.findOne({ where: { heroboard_url: heroboard_url } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to check URL uniqueness with error: ${error.message}`);
        }

        if (item)
        {
            throw new ValidationError(ValidationError.DUPLICATE_ENTRY, `Item with URL ${heroboard_url} already exists.`, ["heroboard_url"], { resource: ResourceTypes.ITEM });
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param item - The item to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(item: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IItem | IItem[] | IPaginatedResult<IItem>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ItemDataValidator.outputValidate,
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
