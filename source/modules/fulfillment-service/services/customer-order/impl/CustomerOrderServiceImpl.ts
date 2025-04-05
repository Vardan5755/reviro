import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { TransactionEnvType } from "@common/io/enum/Transaction";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import {
    PartnerAccessControlServiceImpl
} from "@common/partner/impl/PartnerAccessControlServiceImpl";
import {
    PartnerAccessControlService
} from "@common/partner/PartnerAccessControlService";
import Batch from "@config/db/models/Batch";
import Company from "@config/db/models/Company";
import Customer from "@config/db/models/Customer";
import CustomerOrder from "@config/db/models/CustomerOrder";
import CustomerOrderItems from "@config/db/models/CustomerOrderItems";
import Item from "@config/db/models/Item";
import Location from "@config/db/models/Location";
import Partner from "@config/db/models/Partner";
import Shipping from "@config/db/models/Shipping";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { BadRequestError } from "@errors/BadRequestError";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    CustomerOrderService
} from "@modules/fulfillment-service/services/customer-order/CustomerOrderService";
import {
    IAssignCustomerOrder,
    ICustomerOrder,
    ICustomerOrderItem,
    ICustomerOrderStatusUpdate
} from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import {
    CustomerOrderDataValidator
} from "@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions, Transaction } from "sequelize";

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
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerOrderServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = PartnerAccessControlServiceImpl.getInstance();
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
            CustomerOrderServiceImpl.instance = new CustomerOrderServiceImpl(Enforce);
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
            customerOrder = await CustomerOrder.create(body, { transaction: options.transaction });

            const customerOrderItems: ICustomerOrderItem[] = body.items.map((item: IItem): ICustomerOrderItem => ({
                item_id: item.item_id,
                order_quantity: item.order_quantity,
                customer_order_id: customerOrder.customer_order_id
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

        return await this.getValidatedCustomerOrderWithItems(customerOrder.customer_order_id, options.transaction, transaction ? TransactionEnvType.INTERNAL : TransactionEnvType.EXTERNAL);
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

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        try
        {
            await customerOrder.destroy();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer order with error:  ${error.message}`);
        }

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

        return await this.getValidatedCustomerOrderWithItems(id);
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
    public async assignBatchesToCustomerOrder(body: IAssignCustomerOrder, service_data: IServiceData): Promise<void>
    {
        try
        {
            await this.assignScannedBatchesToCustomerOrder(body, service_data);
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

        let customerOrder: CustomerOrder;

        try
        {
            customerOrder = await CustomerOrder.findByPk(id, {
                ...options,
                include: [
                    Customer,
                    { model: Company, include: [Subscription] },
                    { model: Location, include: [Shipping] },
                    Partner,
                    {
                        model: Item,
                        through: {
                            as: "customer_order_items",
                            attributes: ["order_quantity"]
                        }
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

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        const result: ICustomerOrder = {
            ...plainCustomerOrder,
            items: plainCustomerOrder.items.map((item: Partial<IItem>) => ({
                ...item,
                order_quantity: Number(item.customer_order_items.order_quantity)
            }))
        };

        return <ICustomerOrder> this.validateOutput(result, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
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
            defaultSortBy: "customer_order_id",
            searchFields: [
                "status",
                "priority"
            ]
        });

        let customerOrders: IPaginatedResult<ICustomerOrder>;

        try
        {
            customerOrders = await PaginationUtils.paginate<CustomerOrder, ICustomerOrder>(CustomerOrder, paginationParams, {
                where: this.partnerAccessControlService.buildPartnerWhere<ICustomerOrder>(service_data.verified_user, filters), ...options,
                include: [
                    Customer,
                    { model: Company, include: [Subscription] },
                    { model: Location, include: [Shipping] },
                    Partner,
                    {
                        model: Item,
                        through: {
                            as: "customer_order_items",
                            attributes: ["order_quantity"]
                        }
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customer order with error:  ${error.message}`);
        }

        customerOrders.data = customerOrders.data.map((customerOrder: ICustomerOrder) =>
        {
            return {
                ...customerOrder,
                items: customerOrder.items.map((item: IItem) => ({
                    ...item,
                    order_quantity: Number(item.customer_order_items.order_quantity)
                }))
            };
        });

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
    private async assignScannedBatchesToCustomerOrder(body: IAssignCustomerOrder, service_data: IServiceData): Promise<void>
    {
        /// TODO: enforce partner access
        // this.partnerAccessControlService.enforcePartnerAccess<Partial<CustomerOrder>>(customerOrder, service_data.verified_user);
        const { id, redirect_url, assignments } = body;

        const allUrls: string[] = assignments.flatMap(assignment => assignment.batch_urls);

        const batches: Batch[] = await Batch.findAll({ where: { qr_code_url: allUrls } });

        const batchUrlToBatchMap = new Map(batches.map((batch: Batch) => [
            batch.qr_code_url,
            batch
        ]));

        const updates: Promise<Batch>[] = [];

        for (const assignment of assignments)
        {
            // @ts-ignore
            const { item_id, batch_urls } = assignment;

            for (const url of batch_urls)
            {
                const batch: Batch = batchUrlToBatchMap.get(url);

                if (!batch)
                {
                    throw new ValidationError(ValidationError.INPUT, `Batch with QR code ${url} not found`);
                }

                batch.redirect_url = redirect_url;
                batch.customer_order_id = id;

                updates.push(batch.save());
            }
        }

        await Promise.all(updates);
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
            const dbOrders: CustomerOrder[] = await CustomerOrder.findAll({ where: { customer_order_id: ids }, transaction });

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
                    Partner,
                    {
                        model: Item,
                        through: {
                            as: "customer_order_items",
                            attributes: ["order_quantity"]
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
                        order_quantity: Number(item.customer_order_items.order_quantity)
                    }))
                });
            }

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
            order_quantity: item.order_quantity,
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
     * @param id - The ID of the customer-order.
     * @param transaction - Sequelize transaction for consistency.
     * @param transactionEnvType - The type of transaction environment.
     * @returns The validated order with enriched item data.
     * @throws ServerError.INTERNAL if retrieval fails.
     */
    private async getValidatedCustomerOrderWithItems(id: string, transaction?: Transaction, transactionEnvType?: TransactionEnvType): Promise<ICustomerOrder>
    {
        const updatedOrder: CustomerOrder = await CustomerOrder.findByPk(id, {
            include: [
                Customer,
                { model: Company, include: [Subscription] },
                { model: Location, include: [Shipping] },
                Partner,
                {
                    model: Item,
                    through: {
                        as: "customer_order_items",
                        attributes: ["order_quantity"]
                    }
                }
            ],
            transaction
        });

        if (transactionEnvType === TransactionEnvType.INTERNAL)
        {
            await transaction.commit();
        }

        const customerOrder: ICustomerOrder = updatedOrder.toJSON<ICustomerOrder>();

        return <ICustomerOrder> this.validateOutput({
            ...customerOrder,
            items: customerOrder.items.map((item: Partial<IItem>) => ({
                ...item,
                order_quantity: Number(item.customer_order_items.order_quantity)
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
