import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { TransactionEnvType } from "@common/io/enum/Transaction";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Batch from "@config/db/models/Batch";
import Company from "@config/db/models/Company";
import Customer from "@config/db/models/Customer";
import CustomerOrder from "@config/db/models/CustomerOrder";
import CustomerOrderItems from "@config/db/models/CustomerOrderItems";
import Item from "@config/db/models/Item";
import Location from "@config/db/models/Location";
import OrderItems from "@config/db/models/OrderItems";
import Shipping from "@config/db/models/Shipping";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { BadRequestError } from "@errors/BadRequestError";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { CustomerOrderService } from "@modules/fulfillment-service/services/customer-order/CustomerOrderService";
import {
    IAssignCustomerOrder,
    IAssignment,
    ICustomerOrder,
    ICustomerOrderItem,
    ICustomerOrderStatusUpdate
} from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import {
    CustomerOrderDataValidator
} from "@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator";
import { ItemServiceImpl } from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import {FindOptions, Includeable, Op, Transaction} from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import Partner from "@config/db/models/Partner";
import Region from "@config/db/models/Region";
import { v4 as uuidv4 } from "uuid";
import { HashUtils } from "@utils/hash/HashUtils";
import { HashAlgorithms, HashAlgorithmsDigest } from "@common/io/enum/Hash";

/**
 * Service class for managing customer-orders.
 */
export class CustomerOrderServiceImpl implements CustomerOrderService
{
    /**
     * Singleton instance of CustomerOrderService.
     */
    private static instance: CustomerOrderService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerOrderServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of CustomerOrderService.
     *
     * @returns The singleton instance of CustomerOrderService.
     */
    public static getInstance(): CustomerOrderService
    {
        if (!CustomerOrderServiceImpl.instance)
        {
            CustomerOrderServiceImpl.instance = new CustomerOrderServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return CustomerOrderServiceImpl.instance;
    }

    /**
     * Creates a new customer-order.
     *
     * @param body - The request body containing customer-order data.
     * @param options - The options to use when creating the customer-order.
     * @param service_data - The service data containing user information.
     * @returns The created customer-order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order creation fails.
     */
    public async create(body: Partial<ICustomerOrder>, options: FindOptions = {}, service_data?: IServiceData): Promise<ICustomerOrder>
    {
        let transaction: Transaction = null;

        if (!options.transaction)
        {
            transaction = await PostgresManager.getInstance().sequelize.transaction();
            options.transaction = transaction;
        }

        let customerOrder: CustomerOrder;

        try
        {
            const customer_order_id: string = uuidv4();
            const customer_order_short_id: string =
                HashUtils.generateHashAndSlice(customer_order_id, HashAlgorithms.SHA_1, HashAlgorithmsDigest.HEX, 3);

            customerOrder = await CustomerOrder.create({ customer_order_id, customer_order_short_id, ...body }, { transaction: options.transaction });

            const customerOrderItems: ICustomerOrderItem[] = body.items.map((item: IItem): ICustomerOrderItem => ({
                item_id: item.item_id,
                order_quantity: item.order_quantity * item.batch_size,
                customer_order_id: customerOrder.customer_order_id,
                batch_quantity: item.order_quantity,
                batch_size: item.batch_size
            }));

            await CustomerOrderItems.bulkCreate(customerOrderItems, { transaction: options.transaction });
        }
        catch (error)
        {
            if (transaction)
            {
                await transaction.rollback();
            }

            throw new ServerError(ServerError.INTERNAL, `Failed to create customerOrder with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER_ORDER);

        return await this.getValidatedCustomerOrder(service_data, customerOrder.customer_order_id, options.transaction, transaction ? TransactionEnvType.INTERNAL : TransactionEnvType.EXTERNAL);
    };

    /**
     * Delete a customer-order by ID.
     *
     * @param body - The request body containing customer-order ID.
     * @param service_data - The service data containing user information.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;

        let customerOrder: CustomerOrder;

        try
        {
            customerOrder = await CustomerOrder.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer order with error:  ${error.message}`);
        }

        if (!customerOrder)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer Order with ID ${id} not found.`);
        }

        const plainCustomerOrder: ICustomerOrder = customerOrder.toJSON<ICustomerOrder>();

        this.partnerAccessControlService.enforcePartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        try
        {
            await customerOrder.destroy();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer order with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER_ORDER);

        return { id };
    };

    /**
     * Updates a customer-order.
     *
     * @param body - The request body containing customer-order data.
     * @param service_data - The service data containing user information.
     * @returns The updated customer-order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order update fails.
     */
    public async update(body: Partial<ICustomerOrder>, service_data: IServiceData): Promise<ICustomerOrder>
    {
        const { id, items: incomingItems = [], ...updatedValues } = body;

        const customerOrderToUpdate: CustomerOrder = await this.fetchCustomerOrderOrFail(id);

        this.partnerAccessControlService.enforcePartnerAccess<Partial<CustomerOrder>>(customerOrderToUpdate, service_data.verified_user);

        const existingItems: Partial<IItem>[] = customerOrderToUpdate.toJSON <ICustomerOrder>().items ?? [];
        const existingItemIds: string[] = existingItems.map((item: IItem): string => item.item_id);
        const incomingItemIds: string[] = (incomingItems || []).map((item: IItem): string => item.item_id);

        const itemsToRemove: string[] = existingItemIds.filter((id: string): boolean => !incomingItemIds.includes(id));
        const itemsToAdd: Partial<IItem>[] = (incomingItems || []).filter(
            (item: IItem): boolean => !existingItemIds.includes(item.item_id)
        );

        if (incomingItems && (existingItemIds.length - itemsToRemove.length + itemsToAdd.length) <= 0)
        {
            throw new BadRequestError(BadRequestError.BAD_ACTION, "At least one item must be present in the order.");
        }

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            await customerOrderToUpdate.update(updatedValues, { transaction });

            await this.removeCustomerOrderItems(id, itemsToRemove, transaction);
            await this.addCustomerOrderItems(id, itemsToAdd, transaction);

            await transaction.commit();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update customer order: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER_ORDER);

        return await this.getValidatedCustomerOrder(service_data, id);
    }

    /**
     * Updates the statuses of multiple customer-orders in a batch.
     *
     * @param customerOrders - An array of customer-orders to update.
     * @param service_data - The service data containing user information.
     * @returns An array of updated customer-orders.
     * @throws ValidationError if validation fails.
     * @throws ServerError if batch update fails.
     */
    public async updateStatusesBatch(customerOrders: ICustomerOrderStatusUpdate, service_data: IServiceData): Promise<ICustomerOrder[]>
    {
        if (!customerOrders || !customerOrders.ids?.length)
        {
            throw new BadRequestError(BadRequestError.BAD_ACTION, "At least one customer order must be present.");
        }

        try
        {
            return await this.updateStatusesBatchRaw(customerOrders, service_data);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update customer orders: ${error.message}`);
        }
    }

    /**
     * Assigns scanned batches to a customer-order.
     *
     * @param body - The request body containing customer-order ID and batch assignments.
     * @param service_data - The service data containing user information.
     * @throws ValidationError if validation fails.
     * @throws ServerError if assignment fails.
     */
    public async assignBatchesToCustomerOrder(body: IAssignCustomerOrder, service_data: IServiceData): Promise<ICustomerOrder>
    {
        try
        {
            return this.assignScannedBatchesToCustomerOrder(body, service_data);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to assign batches to customer order: ${error.message}`);
        }
    }

    /**
     * Gets a customer-order by ID.
     *
     * @param body - The request body containing customer-order ID.
     * @param options - The options to use when finding the customer-order.
     * @param service_data - The service data containing user information.
     * @returns The customer-order with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<ICustomerOrder>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.CUSTOMER_ORDER);

        const cachedCustomerOrder: ICustomerOrder = await this.cacheUtils.get<ICustomerOrder>(cacheKey);

        if (cachedCustomerOrder)
        {
            return cachedCustomerOrder;
        }

        let customerOrder: CustomerOrder;
        let allBatches: Batch[];

        try
        {
            customerOrder = await CustomerOrder.findByPk(id, {
                ...options,
                include: [
                    Customer,
                    { model: Company, include: [Subscription] },
                    { model: Location, include: [Shipping] },
                    {
                        model: Partner,
                        as: "partner",
                        include: [Region]
                    },
                    {
                        model: Item,
                        through: {
                            as: "customer_order_items"
                        },
                        paranoid: false
                    }
                ]
            });

            allBatches = await Batch.findAll({
                where: {
                    customer_order_id: id
                },
                attributes: [
                    "qr_code_url",
                    "order_item_id"
                ],
                include: [
                    {
                        model: OrderItems,
                        attributes: ["item_id"]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customerOrder by id with error:  ${error.message}`);
        }

        if (!customerOrder)
        {
            throw new ServerError(ServerError.NOT_FOUND, `CustomerOrder with ID ${id} not found.`);
        }

        const plainCustomerOrder: ICustomerOrder = customerOrder.toJSON<ICustomerOrder>();

        this.partnerAccessControlService.enforcePartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        const batchMap = new Map<string, string[]>();

        allBatches.forEach((batch: Batch): void =>
        {
            const itemId: string = batch.order_item?.item_id;

            if (!itemId)
            {
                return;
            }

            const urls: string[] = batchMap.get(itemId) || [];
            urls.push(batch.qr_code_url);
            batchMap.set(itemId, urls);
        });

        let orderAmount: number = 0;

        const result: ICustomerOrder = {
            ...plainCustomerOrder,
            items: plainCustomerOrder.items.map((item: Partial<IItem>) =>
            {
                orderAmount += Number(item.customer_order_items.batch_quantity) * Number(item.price_per_batch);

                const batch_urls: string[] = batchMap.get(item.item_id) || [];

                return {
                    ...item,
                    order_quantity: Number(item.customer_order_items.order_quantity),
                    batch_quantity: Number(item.customer_order_items.batch_quantity),
                    batch_size: Number(item.customer_order_items.batch_size),
                    batch_urls
                };
            })
        };

        result.amount = orderAmount;

        const validatedOutput = <ICustomerOrder> this.validateOutput(result, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetches all customer-orders.
     *
     * @returns An array of all customer-orders.
     * @throws ServerError if customer-order retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<ICustomerOrder>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "created_at",
            searchFields: [
                "status",
                "priority",
                "customer_order_id",
                "customer_order_short_id",
            ]
        });

        let customerOrders: IPaginatedResult<ICustomerOrder>;
        let allBatches: Batch[];

        const searchValue: string = typeof params["search_value"] === "string" ? params["search_value"].trim() : "";

        const baseWhere = this.partnerAccessControlService.buildPartnerWhere<ICustomerOrder>(service_data.verified_user, filters);

        let combinedWhere;

        if (searchValue)
        {
            const matchingOrders = await CustomerOrder.findAll({
                attributes: ["customer_order_id"],
                include: [
                    { model: Company, required: false, attributes: [] },
                    { model: Location, required: false, attributes: [] }
                ],
                where: {
                    [Op.and]: [
                        baseWhere,
                        {
                            [Op.or]: [
                                { status: { [Op.iLike]: `%${searchValue}%` } },
                                { priority: { [Op.iLike]: `%${searchValue}%` } },
                                { customer_order_id: { [Op.iLike]: `%${searchValue}%` } },
                                { customer_order_short_id: { [Op.iLike]: `%${searchValue}%` } },
                                { "$company.name$": { [Op.iLike]: `%${searchValue}%` } },
                                { "$location.name$": { [Op.iLike]: `%${searchValue}%` } }
                            ]
                        }
                    ]
                },
                raw: true,
                subQuery: false,
            });

            const matchingIds = matchingOrders.map(row => row.customer_order_id);

            if (matchingIds.length === 0) {
                return {
                    data: [],
                    pages: {
                        current: paginationParams.page || 1,
                        hasNext: false,
                        hasPrev: false,
                        next: 0,
                        prev: 0,
                        total_pages: 0,
                        total_items: 0,
                    }
                } as IPaginatedResult<ICustomerOrder>;
            }

            combinedWhere = {
                [Op.and]: [
                    { customer_order_id: { [Op.in]: matchingIds } },
                    baseWhere,
                ],
            };
        }
        else
        {
            combinedWhere = baseWhere;
        }

        const companyInclude: Includeable = {
            model: Company,
            include: [Subscription],
            required: false,
        };

        const locationInclude: Includeable = {
            model: Location,
            include: [Shipping],
            required: false,
        };

        try
        {
            customerOrders = await PaginationUtils.paginate<CustomerOrder, ICustomerOrder>(
                CustomerOrder,
                paginationParams,
                {
                    where: combinedWhere,
                    include: [
                        Customer,
                        companyInclude,
                        locationInclude,
                        {
                            model: Partner,
                            as: "partner",
                            include: [Region]
                        },
                        {
                            model: Item,
                            through: {
                                as: "customer_order_items"
                            },
                            paranoid: false
                        }
                    ],
                    subQuery: true,
                    distinct: true,
                    logging: console.log
                }
            );

            const customerOrderIds: string[] = customerOrders.data.map((order: ICustomerOrder): string => order.customer_order_id);

            allBatches = await Batch.findAll({
                where: {
                    customer_order_id: customerOrderIds
                },
                attributes: [
                    "qr_code_url",
                    "customer_order_id",
                    "order_item_id"
                ],
                include: [
                    {
                        model: OrderItems,
                        attributes: ["item_id"]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customer order with error:  ${error.message}`);
        }

        const batchMap = new Map<string, string[]>();

        allBatches.forEach((batch: Batch): void =>
        {
            const itemId: string = batch.order_item?.item_id;
            const key = `${batch.customer_order_id}-${itemId}`;
            const urls: string[] = batchMap.get(key) || [];
            urls.push(batch.qr_code_url);
            batchMap.set(key, urls);
        });

        customerOrders.data = customerOrders.data.map((customerOrder: ICustomerOrder) =>
        {
            let orderAmount: number = 0;

            const result = {
                ...customerOrder,
                items: customerOrder.items.map((item: IItem) =>
                {
                    const batch_urls: string[] = batchMap.get(`${customerOrder.customer_order_id}-${item.item_id}`) || [];
                    orderAmount += Number(item.customer_order_items.batch_quantity) * Number(item.price_per_batch);

                    return {
                        ...item,
                        order_quantity: Number(item.customer_order_items.order_quantity),
                        batch_quantity: Number(item.customer_order_items.batch_quantity),
                        batch_size: Number(item.customer_order_items.batch_size),
                        batch_urls
                    };
                })
            };

            result.amount = orderAmount;

            return result;
        }).sort((a, b) => b.created_at - a.created_at);

        return <IPaginatedResult<ICustomerOrder>> this.validateOutput(customerOrders, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Assigns scanned batches to a customer-order.
     *
     * @param body - The request body containing customer-order ID and batch assignments.
     * @param service_data - The service data containing user information.
     * @throws ValidationError if validation fails.
     * @throws ServerError if assignment fails.
     */
    // TODO: optimize this function and make it more readable
    private async assignScannedBatchesToCustomerOrder(body: IAssignCustomerOrder, service_data: IServiceData): Promise<ICustomerOrder>
    {
        /// TODO: enforce partner access
        // this.partnerAccessControlService.enforcePartnerAccess<Partial<CustomerOrder>>(customerOrder, service_data.verified_user);
        const {
            id,
            redirect_url,
            assignments,
            status,
            image,
            tracking_id
        } = body;

        const itemIdToBatchUrls: Map<string, string[]> = new Map<string, string[]>();

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            const [
                _,
                [updatedCustomerOrder]
            ] = await CustomerOrder.update(
                { status, image, tracking_id },
                {
                    where: { customer_order_id: id },
                    returning: true,
                    transaction
                }
            );

            const batchSizeValues: string[] = [];
            const batchSizeReplacements: Record<string, string | number> = {};

            assignments.forEach((assignment: IAssignment, index: number): void =>
            {
                const idx: number = index + 1;
                batchSizeValues.push(`(:customer_order_id_${idx}, :item_id_${idx}, :batch_quantity_${idx})`);
                batchSizeReplacements[`customer_order_id_${idx}`] = id;
                batchSizeReplacements[`item_id_${idx}`] = assignment.item_id;
                batchSizeReplacements[`batch_quantity_${idx}`] = assignment.batch_quantity;
            });

            // language=SQL format=false
            const updateCustomerOrderItemsQuery = `
                UPDATE customer_order_items AS coi SET 
                  batch_quantity = data.batch_quantity
                FROM (
                    VALUES ${batchSizeValues.join(",\n")}
                ) AS data(customer_order_id, item_id, batch_quantity)
                WHERE coi.customer_order_id = data.customer_order_id AND coi.item_id = data.item_id;
            `;

            await PostgresManager.getInstance().sequelize.query(updateCustomerOrderItemsQuery, {
                replacements: batchSizeReplacements,
                transaction
            });

            const batchUpdateValues: string[] = [];
            const batchUpdateReplacements: Record<string, string> = {};
            let batchIdx: number = 1;

            for (const assignment of assignments)
            {
                itemIdToBatchUrls.set(assignment.item_id, assignment.batch_urls);

                for (const url of assignment.batch_urls)
                {
                    batchUpdateValues.push(`(:qr_code_url_${batchIdx}, :redirect_url_${batchIdx}, :customer_order_id_${batchIdx})`);
                    batchUpdateReplacements[`qr_code_url_${batchIdx}`] = url;
                    batchUpdateReplacements[`redirect_url_${batchIdx}`] = redirect_url;
                    batchUpdateReplacements[`customer_order_id_${batchIdx}`] = id;
                    batchIdx++;
                }
            }

            // language=SQL format=false
            const updateBatchQuery = `
                UPDATE batches AS b SET 
                  redirect_url = data.redirect_url,
                  customer_order_id = data.customer_order_id
                FROM (
                  VALUES ${batchUpdateValues.join(",\n")}
                ) AS data(qr_code_url, redirect_url, customer_order_id)
                WHERE b.qr_code_url = data.qr_code_url;
            `;

            await PostgresManager.getInstance().sequelize.query(updateBatchQuery, {
                replacements: batchUpdateReplacements,
                transaction
            });

            const partnerId: string = service_data?.verified_user?.partner_id || updatedCustomerOrder.partner_id;

            const stockUpdateValues: string[] = [];
            const stockUpdateReplacements: Record<string, string | number> = {};

            assignments.forEach((item: IAssignment, index: number): void =>
            {
                const i: number = index + 1;
                stockUpdateValues.push(`(:partner_id_${i}, :item_id_${i}, :decrement_${i})`);
                stockUpdateReplacements[`partner_id_${i}`] = partnerId;
                stockUpdateReplacements[`item_id_${i}`] = item.item_id;
                stockUpdateReplacements[`decrement_${i}`] = item.order_quantity;
            });

            // language=SQL format=false
            const stockUpdateQuery = `
                UPDATE partner_items AS pi SET
                  current_stock = GREATEST(0, pi.current_stock - data.decrement)
                FROM (
                  VALUES ${stockUpdateValues.join(",\n")}
                ) AS data(partner_id, item_id, decrement)
                WHERE pi.partner_id = data.partner_id AND pi.item_id = data.item_id;
            `;

            await PostgresManager.getInstance().sequelize.query(stockUpdateQuery, {
                transaction,
                replacements: stockUpdateReplacements
            });

            const validatedCustomerOrderWithItems: ICustomerOrder = await this.getValidatedCustomerOrder(service_data, id, transaction);

            const itemIdToThresholdQuantityMap: Map<string, number> = new Map<string, number>();

            validatedCustomerOrderWithItems.items = validatedCustomerOrderWithItems.items.map((item: IItem): IItem =>
            {
                itemIdToThresholdQuantityMap.set(item.item_id, item.threshold_quantity);

                return {
                    ...item,
                    batch_urls: itemIdToBatchUrls.get(item.item_id) || []
                };
            });

            const itemIds: string[] = assignments.map((assignment: IAssignment): string => assignment.item_id);

            await ItemServiceImpl.getInstance().triggerStockUpdate(itemIds, itemIdToThresholdQuantityMap, partnerId, { transaction });

            await transaction.commit();

            await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER_ORDER, CacheKeys.PARTNER_ITEMS);

            return validatedCustomerOrderWithItems;
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to assign scanned batches: ${error.message}`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param customerOrder - The customer-order to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(customerOrder: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ICustomerOrder | ICustomerOrder[] | IPaginatedResult<ICustomerOrder>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CustomerOrderDataValidator.outputValidate,
            [ValidationTypes.ALL]: CustomerOrderDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: CustomerOrderDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: CustomerOrderDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](customerOrder);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };

    /**
     * Updates the statuses of multiple customer-orders in a batch.
     *
     * @param customerOrders - An array of customer-orders to update.
     * @param service_data - The service data containing user information.
     * @returns An array of updated customer-orders.
     * @throws ServerError if batch update fails.
     */
    private async updateStatusesBatchRaw(customerOrders: ICustomerOrderStatusUpdate, service_data: IServiceData): Promise<ICustomerOrder[]>
    {
        const { status, ids } = customerOrders;

        if (!ids || !ids.length)
        {
            return [];
        }

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            const dbOrders: CustomerOrder[] = await CustomerOrder.findAll({
                where: { customer_order_id: ids },
                transaction
            });

            for (const order of dbOrders)
            {
                this.partnerAccessControlService.enforcePartnerAccess<Partial<CustomerOrder>>(order, service_data.verified_user);
            }

            const values: string[] = [];
            const replacements: Record<string, string> = {};

            ids.forEach((id: string, index: number) =>
            {
                const idx = index + 1;
                values.push(`(:customer_order_id_${idx}, :status_${idx})`);
                replacements[`customer_order_id_${idx}`] = id;
                replacements[`status_${idx}`] = status;
            });

            // language=SQL format=false
            const updateQuery = `
                UPDATE customer_orders AS co SET
                    status = data.status
                FROM (
                    VALUES ${values.join(", ")}
                ) AS data(customer_order_id, status)
                WHERE co.customer_order_id = data.customer_order_id;
        `;

            await PostgresManager.getInstance().sequelize.query(updateQuery, {
                transaction,
                replacements
            });

            const updatedOrders: CustomerOrder[] = await CustomerOrder.findAll({
                where: { customer_order_id: ids },
                include: [
                    Customer,
                    { model: Company, include: [Subscription] },
                    { model: Location, include: [Shipping] },
                    {
                        model: Partner,
                        as: "partner",
                        include: [Region]
                    },
                    {
                        model: Item,
                        through: {
                            as: "customer_order_items"
                        }
                    }
                ],
                transaction
            });

            await transaction.commit();

            const plainCustomerOrders: ICustomerOrder[] = [];

            for (const customerOrder of updatedOrders)
            {
                const plainCustomerOrder: ICustomerOrder = customerOrder.toJSON<ICustomerOrder>();

                plainCustomerOrders.push({
                    ...plainCustomerOrder,
                    items: plainCustomerOrder.items.map((item: IItem) => ({
                        ...item,
                        order_quantity: Number(item.customer_order_items.order_quantity),
                        batch_quantity: Number(item.customer_order_items.batch_quantity)
                    }))
                });
            }

            await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER_ORDER);

            return plainCustomerOrders;
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to update statuses: ${error.message}`);
        }
    }

    /**
     * Fetches a customer-order by ID with its associated items.
     * Throws an error if the customer-order is not found.
     *
     * @param id - The ID of the order to fetch.
     * @returns The Sequelize Order instance.
     * @throws ServerError.NOT_FOUND if the order does not exist.
     */
    private async fetchCustomerOrderOrFail(id: string): Promise<CustomerOrder>
    {
        const order: CustomerOrder = await CustomerOrder.findByPk(id, { include: [Item] });

        if (!order)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer order with ID ${id} not found.`);
        }

        return order;
    }

    /**
     * Removes the association between a customer-order and specific items.
     *
     * @param customerOrderId - The ID of the customer-order.
     * @param itemIds - An array of item IDs to remove from the customer-order.
     * @param transaction - Sequelize transaction for consistency.
     * @returns Promise<void>
     */
    private async removeCustomerOrderItems(customerOrderId: string, itemIds: string[], transaction: Transaction): Promise<void>
    {
        if (!itemIds.length)
        {
            return;
        }

        await CustomerOrderItems.destroy({
            where: {
                customer_order_id: customerOrderId,
                item_id: itemIds
            },
            transaction
        });
    }

    /**
     * Adds new items to a customer-order by creating entries in the CustomerOrderItems junction table.
     *
     * @param customerOrderId - The ID of the customer-order.
     * @param items - An array of items to add.
     * @param transaction - Sequelize transaction for consistency.
     * @returns The created CustomerOrderItems entries.
     */
    private async addCustomerOrderItems(
        customerOrderId: string,
        items: Partial<IItem>[],
        transaction: Transaction
    ): Promise<CustomerOrderItems[]>
    {
        if (!items.length)
        {
            return [];
        }

        const newCustomerOrderItem: ICustomerOrderItem[] = items.map((item: IItem): ICustomerOrderItem => ({
            customer_order_id: customerOrderId,
            order_quantity: item.order_quantity * item.batch_size,
            batch_quantity: item.batch_quantity || item.min_order_quantity,
            batch_size: item.batch_size,
            item_id: item.item_id
        }));

        return await CustomerOrderItems.bulkCreate(newCustomerOrderItem, {
            transaction,
            returning: true
        });
    }

    /**
     * Fetches the latest version of the customer-order including associated tables.
     * Applies final output validation before returning.
     *
     * @param service_data - The service data containing user information.
     * @param id - The ID of the customer-order.
     * @param transaction - Sequelize transaction for consistency.
     * @param transactionEnvType - The type of transaction environment.
     * @returns The validated order with enriched item data.
     * @throws ServerError.INTERNAL if retrieval fails.
     */
    private async getValidatedCustomerOrder(service_data: IServiceData, id: string, transaction?: Transaction, transactionEnvType?: TransactionEnvType): Promise<ICustomerOrder>
    {
        const updatedOrder: CustomerOrder = await CustomerOrder.findByPk(id, {
            include: [
                Customer,
                { model: Company, include: [Subscription] },
                { model: Location, include: [Shipping] },
                {
                    model: Partner,
                    as: "partner",
                    include: [Region]
                },
                {
                    model: Item,
                    through: {
                        as: "customer_order_items",
                        attributes: [
                            "order_quantity",
                            "batch_quantity"
                        ]
                    }
                }
            ],
            transaction
        });

        if (transaction && transactionEnvType === TransactionEnvType.INTERNAL)
        {
            await transaction.commit();
        }

        const customerOrder: ICustomerOrder = updatedOrder.toJSON<ICustomerOrder>();
        let orderAmount: number = 0;

        const result = {
            ...customerOrder,
            items: customerOrder.items.map((item: Partial<IItem>) =>
            {
                orderAmount += Number(item.customer_order_items.batch_quantity) * Number(item.price_per_batch);

                return {
                    ...item,
                    order_quantity: Number(item.customer_order_items.order_quantity),
                    batch_quantity: Number(item.customer_order_items.batch_quantity)
                };
            })
        };

        result.amount = orderAmount;

        return <ICustomerOrder> this.validateOutput(result);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
