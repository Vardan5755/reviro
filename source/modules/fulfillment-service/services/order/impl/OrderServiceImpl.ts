import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import Batch, { IBatch } from "@config/db/models/Batch";
import Item from "@config/db/models/Item";
import Order from "@config/db/models/Order";
import OrderItems from "@config/db/models/OrderItems";
import Partner from "@config/db/models/Partner";
import PartnerItems from "@config/db/models/PartnerItems";
import { PostgresManager } from "@config/db/PostgresManager";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { BadRequestError } from "@errors/BadRequestError";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IServiceData, IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { ItemServiceImpl } from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import {
    IGenerateBatchesForOrder,
    IOrder,
    IOrderFetchParams,
    IOrderItem,
    OrderStatus
} from "@modules/fulfillment-service/services/order/io/IOrder";
import { OrderService } from "@modules/fulfillment-service/services/order/OrderService";
import { OrderDataValidator } from "@modules/fulfillment-service/services/order/validator/OrderDataValidator";
import { IPartnerItem } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { FilterUtils } from "@utils/filters/FilterUtils";
import { IFilePath } from "@utils/image/io/IFileUtils";
import { QrUtils } from "@utils/image/QrUtils";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Op, Transaction } from "sequelize";
import { Sequelize } from "sequelize-typescript";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { HashUtils } from "@utils/hash/HashUtils";
import { v4 as uuidv4 } from "uuid";
import { HashAlgorithms, HashAlgorithmsDigest } from "@common/io/enum/Hash";
import {CustomerServiceImpl} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";

/**
 * Service class for managing orders.
 */
export class OrderServiceImpl implements OrderService
{
    /**
     * The singleton instance of OrderService.
     * @private
     */
    private static instance: OrderServiceImpl;

    /**
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * The partner access control service instance.
     */
    private readonly partnerAccessControlService: PartnerAccessControlService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OrderService.getInstance() instead of new.");
        }

        this.partnerAccessControlService = partnerAccessControlService ;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of OrderService.
     *
     * @returns The singleton instance of OrderService.
     */
    public static getInstance(): OrderService
    {
        if (!OrderServiceImpl.instance)
        {
            OrderServiceImpl.instance = new OrderServiceImpl(Enforce, PartnerAccessControlServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return OrderServiceImpl.instance;
    }

    /**
     * Creates a new order.
     *
     * @param body - The request body containing order data.
     * @param service_data - The service data containing user information.
     * @returns The created order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if order creation fails.
     */
    public async create(body: Partial<IOrder>, service_data: IServiceData): Promise<IOrder>
    {
        const user: IUserProfile = service_data.verified_user;

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let order: Order;
        let filesPath: string;

        try
        {
            const uniquePartnerIds: Set<string> = new Set(body.items.map((item: IItem): string => item.partner.partner_id));

            if (uniquePartnerIds.size > 1)
            {
                throw new BadRequestError(BadRequestError.BAD_ACTION, "All items in an order must belong to the same partner.");
            }

            const partnerId: string = user?.partner_id ? user.partner_id : uniquePartnerIds.values().next().value;

            const order_id: string = uuidv4();
            const order_short_id: string =
                HashUtils.generateHashAndSlice(order_id, HashAlgorithms.SHA_1, HashAlgorithmsDigest.HEX, 3);

            order = await Order.create({ order_id, order_short_id, ...body, partner_id: partnerId }, { transaction });

            const orderItems: OrderItems[] = await OrderItems.bulkCreate(
                body.items.map((item: IItem): IOrderItem => ({
                    order_id: order.order_id,
                    item_id: item.item_id,
                    order_quantity: item.order_quantity,
                    received_quantity: item.received_quantity || 0,
                    batch_size: item.batch_size,
                    min_order_quantity: item.min_order_quantity,
                    threshold_quantity: item.threshold_quantity
                })),
                { transaction, returning: true }
            );

            await this.generateBatchesForItems({
                orderId: order.order_id,
                items: body.items,
                orderItems,
                transaction
            });

            // TODO: Refactor to use a queue for this operation
            filesPath = await QrUtils.buildOrderZipArchive(order.order_id);

            await Order.update({ files_path: filesPath }, {
                where: { order_id: order.order_id },
                transaction
            });

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to create order: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ORDER);

        return await this.getValidatedOrderWithItems(order.order_id);
    }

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
        let order: Order;

        try
        {
            order = await Order.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete order with error:  ${error.message}`);
        }

        if (!order)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Order with ID ${id} not found.`);
        }

        const plainItem: IOrder = order.toJSON<IOrder>();

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IOrder>>(plainItem, service_data.verified_user);

        try
        {
            await order.destroy();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete order images with error:  ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ORDER);

        return { id };
    };

    /**
     * Updates an order.
     *
     * @param body - The request body containing order data.
     * @param service_data - The service data containing user information.
     * @returns The updated order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if order update fails.
     */
    public async update(body: Partial<IOrder>, service_data: IServiceData): Promise<IOrder>
    {
        const user: IUserProfile = service_data.verified_user;
        const { id, items: incomingItems = [], ...updatedValues } = body;

        const validParams: Partial<IOrder> = FilterUtils.filterValidObjectValues<IOrder>(updatedValues);
        const orderToUpdate: Order = await this.fetchOrderOrFail(id);

        if (orderToUpdate.status === OrderStatus.ORDER_RECEIVED)
        {
            throw new BadRequestError(BadRequestError.NOT_ALLOWED, "Cannot update an order that has been received.");
        }

        this.partnerAccessControlService.enforcePartnerAccess(orderToUpdate, user);

        const existingItems: IItem[] = orderToUpdate.items ?? [];
        const existingItemIds: string[] = existingItems.map((item: IItem): string => item.item_id);
        const incomingItemIds: string[] = (incomingItems || []).map((item: IItem): string => item.item_id);

        const itemsToRemove: string[] = existingItemIds.filter((id: string): boolean => !incomingItemIds.includes(id));
        const itemsToAdd: IItem[] = (incomingItems || []).filter((item: IItem): boolean => !existingItemIds.includes(item.item_id));
        const itemsToUpdate: IItem[] = (incomingItems || []).filter((item: IItem): boolean => existingItemIds.includes(item.item_id));

        if (incomingItems && (existingItemIds.length - itemsToRemove.length + itemsToAdd.length) <= 0)
        {
            throw new BadRequestError(BadRequestError.BAD_ACTION, "At least one item must be present in the order.");
        }

        const partnerId: string = user?.partner_id ? user.partner_id : body.partner?.partner_id;

        const transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            await orderToUpdate.update(validParams, { transaction });

            await this.removeOrderItems(id, itemsToRemove, transaction);
            await this.updateOrderItems(id, itemsToUpdate, transaction);
            await this.handleOrderReceived(itemsToUpdate, partnerId, body.status, transaction);
            const newOrderItems: OrderItems[] = await this.addOrderItems(id, itemsToAdd, transaction);

            await this.generateBatchesForItems({
                orderId: id,
                items: itemsToAdd,
                orderItems: newOrderItems,
                transaction
            });

            await QrUtils.buildOrderZipArchive(id);

            if (body.status === OrderStatus.ORDER_RECEIVED)
            {
                await QrUtils.deleteOrderFiles(id);
            }

            await transaction.commit();
        }
        catch (error)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to update order: ${error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.ORDER, CacheKeys.ITEM, CacheKeys.PARTNER_ITEMS);

        return await this.getValidatedOrderWithItems(id);
    }

    /**
     * Gets an order by ID.
     *
     * @param body - The request body containing order ID.
     * @param options - The options to use when finding the order.
     * @param service_data - The service data containing user information.
     * @returns The order with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if order retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<IOrder>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.ORDER);

        const cachedOrder: IOrder = await this.cacheUtils.get<IOrder>(cacheKey);

        if (cachedOrder)
        {
            return cachedOrder;
        }

        let order: Order;

        try
        {
            order = await Order.findByPk(id, {
                ...options,
                include: [
                    {
                        model: Partner,
                        include: [PartnerItems]
                    },
                    {
                        model: Item,
                        through: {
                            as: "order_items",
                            attributes: [
                                "order_quantity",
                                "received_quantity",
                                "batch_size",
                                "min_order_quantity",
                                "threshold_quantity"
                            ]
                        },
                        paranoid: false,
                        include: [Partner]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get order by id with error:  ${error.message}`);
        }

        if (!order)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Order with ID ${id} not found.`);
        }

        const plainOrder: IOrder = order.toJSON<IOrder>();

        this.partnerAccessControlService.enforcePartnerAccess<Partial<IOrder>>(plainOrder, service_data.verified_user);

        const itemIdCurrentStockMap: Record<string, number> = {};

        order?.partner?.partner_items?.map((item: IPartnerItem): void =>
        {
            const itemId: string = item.item_id;
            const currentStock: number = item.current_stock;
            itemIdCurrentStockMap[itemId] = Number(currentStock);
        });

        const result: IOrder = {
            ...plainOrder,
            items: plainOrder.items.map((item: IItem) => ({
                ...item,
                current_stock: itemIdCurrentStockMap[item.item_id],
                order_quantity: Number(item.order_items.order_quantity),
                received_quantity: Number(item.order_items.received_quantity),
                batch_size: Number(item.order_items.batch_size),
                min_order_quantity: Number(item.order_items.min_order_quantity),
                threshold_quantity: Number(item.order_items.threshold_quantity)
            }))
        };

        const validatedOutput = <IOrder> this.validateOutput(result, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Fetches all orders.
     *
     * @returns An array of all orders.
     * @throws ServerError if order retrieval fails.
     */
    public async fetchAll(params: IOrderFetchParams, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<IOrder>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "created_at",
            searchFields: [
                "status",
                "order_id",
                "order_short_id"
            ]
        });

        let orders: IPaginatedResult<IOrder>;

        try
        {
            orders = await PaginationUtils.paginate<Order, IOrder>(Order, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<IOrder>(service_data.verified_user, filters), ...options,
                include: [
                    {
                        model: Partner,
                        include: [PartnerItems],
                        where: params.partner_id ? { partner_id: params.partner_id } : undefined
                    },
                    {
                        model: Item,
                        through: {
                            as: "order_items",
                            attributes: [
                                "order_quantity",
                                "received_quantity",
                                "batch_size",
                                "min_order_quantity",
                                "threshold_quantity"
                            ]
                        },
                        paranoid: false,
                        include: [Partner]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all orders with error:  ${error.message}`);
        }

        const itemIdCurrentStockMap: Record<string, number> = {};

        orders.data.map((order: IOrder): void =>
        {
            order?.partner?.partner_items?.map((item: IPartnerItem): void =>
            {
                const itemId: string = item.item_id;
                const currentStock: number = item.current_stock;
                itemIdCurrentStockMap[itemId] = Number(currentStock);
            });
        });

        orders.data = orders.data.map((order: IOrder) =>
        {
            return {
                ...order,
                items: order.items.map((item: IItem) => ({
                    ...item,
                    current_stock: itemIdCurrentStockMap[item.item_id],
                    order_quantity: Number(item.order_items.order_quantity),
                    received_quantity: Number(item.order_items.received_quantity),
                    batch_size: Number(item.order_items.batch_size),
                    min_order_quantity: Number(item.order_items.min_order_quantity),
                    threshold_quantity: Number(item.order_items.threshold_quantity)
                }))
            };
        }).sort((a, b) => b.created_at - a.created_at);

        return <IPaginatedResult<IOrder>> this.validateOutput(orders, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Sends an email with the order zip file.
     *
     * @param body - The request body containing order ID and email.
     * @throws ServerError if email sending fails.
     */
    public async sendOrderZipEmail(body: Partial<IById>): Promise<void>
    {
        const { id, email } = body;

        const { queues } = RabbitConfig;

        const { files_path, file_name } = QrUtils.getOrderZipInfo(id);

        let full_name:string = 'Customer';

        if (email)
        {
            const customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email }, false);

            if (customer?.first_name && customer?.last_name)
            {
                full_name = `${customer.first_name} ${customer.last_name}`;
            }
        }

        const createUserData = {
            from: process.env.FROM_MAIL,
            to: email,
            subject: SendGridTemplates[Actions.SEND_ORDER_FILES_EMAIL].subject,
            data: {
                action: Actions.SEND_ORDER_FILES_EMAIL,
                files_path,
                file_name,
                full_name
            }
        };

        await RabbitManager.getInstance().publish(
            createUserData,
            queues.notificationCommand.exchange,
            queues.notificationCommand.bindingKey
        );
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param order
     * @param type
     */
    public validateOutput(order: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): IOrder | IOrder[] | IPaginatedResult<IOrder>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: OrderDataValidator.outputValidate,
            [ValidationTypes.ALL]: OrderDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: OrderDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](order);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }

    /**
     * Generate batches for items.
     *
     * @param orderId - The order ID.
     * @param items - The items to generate batches for.
     * @param orderItems - The order items to generate batches for.
     * @param transaction - The transaction to use.
     */
    private async generateBatchesForItems({
        orderId,
        items,
        orderItems,
        transaction
    }: IGenerateBatchesForOrder): Promise<void>
    {
        try
        {
            const itemIdToOrderItemMap = new Map(orderItems.map((orderItem: OrderItems): [string, OrderItems] => [
                orderItem.item_id,
                orderItem
            ]));

            const allOrderItems: OrderItems[] = await OrderItems.findAll({
                where: { item_id: items.map((item: IItem): string => item.item_id) },
                attributes: [
                    "order_item_id",
                    "item_id"
                ],
                raw: true
            });

            const batches: Batch[] = await Batch.findAll({
                where: {
                    order_item_id: {
                        [Op.in]: allOrderItems.map((orderItem: OrderItems): string => orderItem.order_item_id)
                    }
                },
                attributes: [
                    "order_item_id",
                    [
                        Sequelize.fn("MAX", Sequelize.col("batch_number")),
                        "max_batch"
                    ]
                ],
                group: ["order_item_id"],
                raw: true
            });

            const itemMaxBatchMap: Record<string, number> = {};

            for (const batch of batches)
            {
                const item: OrderItems = allOrderItems.find((orderItem: OrderItems): boolean => orderItem.order_item_id === batch.order_item_id);

                if (!item)
                {
                    continue;
                }

                const currentMax: number = itemMaxBatchMap[item.item_id] || 0;
                itemMaxBatchMap[item.item_id] = Math.max(currentMax, Number(batch["max_batch"]));
            }

            const allBatches: IBatch[] = [];

            for (const item of items)
            {
                // TODO: add https if it doesnt exists
                const baseUrl: string = item.heroboard_url;
                const orderItem: OrderItems = itemIdToOrderItemMap.get(item.item_id);
                const startBatch: number = itemMaxBatchMap[item.item_id] || 0;
                const quantity: number = orderItem.order_quantity;

                if (quantity < item.min_order_quantity)
                {
                    throw new BadRequestError(BadRequestError.NOT_ALLOWED, `Order quantity for item ${item.item_id} is less than the minimum order quantity: ${item.min_order_quantity}`);
                }

                for (let i = 1; i <= quantity; i++)
                {
                    const batchIndex: number = startBatch + i;
                    const batchUrl = `${baseUrl}/${batchIndex}`;
                    const qrPaths: IFilePath = await QrUtils.generateQRCodeForURL(
                        batchUrl, orderId, item.name, batchIndex, item.template
                    );

                    allBatches.push({
                        order_item_id: orderItem.order_item_id,
                        batch_number: batchIndex,
                        qr_code_url: batchUrl,
                        qr_code_path: qrPaths.relativePath
                    });
                }

                // TODO: Refactor to use a queue for this operation
                // await QrUtils.buildItemZip(orderId, item.item_id);
            }

            await Batch.bulkCreate(allBatches, { transaction });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate batches for items: ${error.message}`);
        }
    }

    /**
     * Fetches an order by ID with its associated items.
     * Throws an error if the order is not found.
     *
     * @param id - The ID of the order to fetch.
     * @returns The Sequelize Order instance.
     * @throws ServerError.NOT_FOUND if the order does not exist.
     */
    private async fetchOrderOrFail(id: string): Promise<Order>
    {
        const order: Order = await Order.findByPk(id, { include: [Item] });

        if (!order)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Order with ID ${id} not found.`);
        }

        return order;
    }

    /**
     * Removes the association between an order and specific items.
     * Also deletes related batches and QR files.
     *
     * @param orderId - The ID of the order.
     * @param itemIds - An array of item IDs to remove from the order.
     * @param transaction - Sequelize transaction for consistency.
     * @returns Promise<void>
     */
    private async removeOrderItems(orderId: string, itemIds: string[], transaction: Transaction): Promise<void>
    {
        if (!itemIds.length)
        {
            return;
        }

        const orderItems: OrderItems[] = await OrderItems.findAll({
            where: { order_id: orderId, item_id: itemIds },
            transaction
        });

        const orderItemIds: string[] = orderItems.map((orderItem: OrderItems): string => orderItem.order_item_id);

        await Batch.destroy({
            where: { order_item_id: orderItemIds },
            transaction
        });
        await OrderItems.destroy({
            where: {
                order_id: orderId,
                item_id: itemIds
            }, transaction
        });

        for (const itemId of itemIds)
        {
            await QrUtils.deleteItemFiles(orderId, itemId);
        }
    }

    /**
     * Handles the received status of an order.
     * Updates the stock of items and increments the stock if the status is ORDER_RECEIVED.
     *
     * @param items - The items to update.
     * @param partnerId - The ID of the partner.
     * @param status - The status of the order.
     * @param transaction - Sequelize transaction for consistency.
     * @returns Promise<void>
     */
    private async handleOrderReceived(items: IItem[], partnerId: string, status: string, transaction: Transaction): Promise<void>
    {
        if (!status || status !== OrderStatus.ORDER_RECEIVED)
        {
            return;
        }

        if (!partnerId)
        {
            throw new ValidationError(ValidationError.INPUT, "Partner ID is required.", ["partner_id"], { resource: ResourceTypes.ORDER });
        }

        const stockUpdateValues: string[] = [];
        const stockUpdateReplacements: Record<string, string | number> = {};

        items.forEach((item: IItem, index: number): void =>
        {
            const i: number = index + 1;
            stockUpdateValues.push(`(:partner_id_${i}, :item_id_${i}, :increment_${i})`);
            stockUpdateReplacements[`partner_id_${i}`] = partnerId;
            stockUpdateReplacements[`item_id_${i}`] = item.item_id;
            stockUpdateReplacements[`increment_${i}`] = item.received_quantity;
        });

        // language=SQL format=false
        const stockUpdateQuery = `
            UPDATE partner_items AS pi SET
                current_stock = GREATEST(0, pi.current_stock + data.increment)
            FROM (
                VALUES ${stockUpdateValues.join(",\n")}
            ) AS data(partner_id, item_id, increment)
            WHERE pi.partner_id = data.partner_id AND pi.item_id = data.item_id;
        `;

        await PostgresManager.getInstance().sequelize.query(stockUpdateQuery, {
            transaction,
            replacements: stockUpdateReplacements
        });

        const itemIdToThresholdQuantityMap: Map<string, number> = new Map<string, number>();

        items.map((item: IItem): Map<string, number> => itemIdToThresholdQuantityMap.set(item.item_id, item.threshold_quantity));

        const itemIds: string[] = items.map((item: IItem): string => item.item_id);

        await ItemServiceImpl.getInstance().triggerStockUpdate(itemIds, itemIdToThresholdQuantityMap, partnerId, { transaction });
    }

    /**
     * Bulk updates the order quantity and received quantity of existing items in an order.
     * Uses a raw SQL query for performance and avoids multiple sequential updates.
     *
     * @param orderId - The ID of the order.
     * @param items - The items to update (must already exist in the order).
     * @param transaction - Sequelize transaction for consistency.
     * @returns Promise<void>
     */
    private async updateOrderItems(orderId: string, items: IItem[], transaction: Transaction): Promise<void>
    {
        if (!items.length)
        {
            return;
        }

        const values: string[] = [];
        const replacements: Record<string, number | string> = {};

        items.forEach((item: IItem, index: number) =>
        {
            const idx: number = index + 1;
            values.push(`(:item_id_${idx}, :order_id_${idx}, :order_quantity_${idx}, :received_quantity_${idx})`);
            replacements[`item_id_${idx}`] = item.item_id;
            replacements[`order_id_${idx}`] = orderId;
            replacements[`order_quantity_${idx}`] = item.order_quantity;
            replacements[`received_quantity_${idx}`] = item.received_quantity || 0;
        });

        // language=SQL format=false
        const updateQuery = `
            UPDATE order_items AS oi SET
                order_quantity = data.order_quantity,
                received_quantity = data.received_quantity
            FROM (
                VALUES ${values.join(", ")}
            ) AS data(item_id, order_id, order_quantity, received_quantity)
            WHERE
                oi.item_id = data.item_id AND
                oi.order_id = data.order_id;
        `;

        await PostgresManager.getInstance().sequelize.query(updateQuery, {
            transaction,
            replacements
        });
    }

    /**
     * Adds new items to an order by creating entries in the OrderItems junction table.
     *
     * @param orderId - The ID of the order.
     * @param items - An array of items to add.
     * @param transaction - Sequelize transaction for consistency.
     * @returns The created OrderItems entries.
     */
    private async addOrderItems(orderId: string, items: IItem[], transaction: Transaction): Promise<OrderItems[]>
    {
        if (!items.length)
        {
            return [];
        }

        const newOrderItems: IOrderItem[] = items.map((item: IItem): IOrderItem => ({
            order_id: orderId,
            item_id: item.item_id,
            order_quantity: item.order_quantity,
            received_quantity: item.received_quantity || 0,
            batch_size: item.batch_size,
            min_order_quantity: item.min_order_quantity,
            threshold_quantity: item.threshold_quantity
        }));

        return await OrderItems.bulkCreate(newOrderItems, {
            transaction,
            returning: true
        });
    }

    /**
     * Fetches the latest version of the order including partner and item associations.
     * Flattens item-specific fields from the OrderItems table into each item.
     * Applies final output validation before returning.
     *
     * @param id - The ID of the order.
     * @returns The validated order with enriched item data.
     * @throws ServerError.INTERNAL if retrieval fails.
     */
    private async getValidatedOrderWithItems(id: string): Promise<IOrder>
    {
        const updatedOrder: Order = await Order.findByPk(id, {
            include: [
                Partner,
                {
                    model: Item,
                    through: {
                        as: "order_items",
                        attributes: [
                            "order_quantity",
                            "received_quantity",
                            "batch_size",
                            "min_order_quantity",
                            "threshold_quantity"
                        ]
                    },
                    include: [Partner]
                }
            ]
        });

        const plain: IOrder = updatedOrder.toJSON<IOrder>();

        return <IOrder> this.validateOutput({
            ...plain,
            items: plain.items.map((item: IItem): IItem => ({
                ...item,
                order_quantity: Number(item.order_items.order_quantity),
                received_quantity: Number(item.order_items.received_quantity),
                batch_size: Number(item.order_items.batch_size),
                min_order_quantity: Number(item.order_items.min_order_quantity),
                threshold_quantity: Number(item.order_items.threshold_quantity)
            }))
        });
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
