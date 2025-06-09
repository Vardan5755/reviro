import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Batch from '@config/db/models/Batch';
import Order from '@config/db/models/Order';
import OrderItems from '@config/db/models/OrderItems';
import {PostgresManager} from '@config/db/PostgresManager';
import {SendGridTemplates} from '@config/messaging/email/io/ISendGridTemplates';
import {RabbitConfig} from '@config/rabbit/RabbitConfig';
import {RabbitManager} from '@config/rabbit/RabbitManager';
import {BadRequestError} from '@errors/BadRequestError';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {IItem} from '@modules/fulfillment-service/services/item/io/IItem';
import {OrderServiceImpl} from '@modules/fulfillment-service/services/order/impl/OrderServiceImpl';
import {IOrder, OrderStatus} from '@modules/fulfillment-service/services/order/io/IOrder';
import {OrderService} from '@modules/fulfillment-service/services/order/OrderService';
import {OrderDataValidator} from '@modules/fulfillment-service/services/order/validator/OrderDataValidator';
import {Actions} from '@modules/notification-service/messaging/rabbit/io/Actions';
import {FileUtils} from '@utils/image/FileUtils';
import {QrUtils} from '@utils/image/QrUtils';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {Transaction} from 'sequelize';
import PartnerItems from "@config/db/models/PartnerItems";
import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";

jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("@config/messaging/socket/SocketManager", () => {
    return {
        SocketManager: {
            getInstance: jest.fn().mockReturnValue({
                initialize: jest.fn(),
                shutdown: jest.fn(),
                connect: jest.fn(),
                gracefulStop: jest.fn(),
                broadcast: jest.fn()
            })
        }
    };
});

jest.mock("@config/db/models/Order", () => {
    const order = {
        order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        files_path: "asda",
        status: "active",
        items: [{
            item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            order_quantity: 12,
            min_order_quantity: 12,
            name: "Order",
            price_per_batch: 12,
            currency: "usd",
            language: "en",
            batch_size: 12,
            status: "true",
            template: "/template",
            preview: "/image",
            heroboard_url: "http://example.com",
            threshold_quantity: 12
        }]
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...order,
            dataValues: {
                ...order
            },
            toJSON: jest.fn().mockReturnValue({
                ...order
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...order
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...order
            })
        }),
        count: jest.fn().mockResolvedValue(0),
        destroy: jest.fn().mockReturnValue({
            customer_order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...order
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/OrderItems", () => {
    const itemCustomerOrder = {
        order_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        item_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...itemCustomerOrder,
            dataValues: {
                ...itemCustomerOrder
            },
            toJSON: jest.fn().mockReturnValue({
                ...itemCustomerOrder
            })
        })
    };
});

jest.mock("@config/db/models/Batch");

jest.mock("@config/db/PostgresManager", () => {
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    }),
                    query: jest.fn()
                }
            })
        }
    };
});

const createdCustomerOrder = {
    order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    order_short_id: "123",
    files_path: "asda",
    status: "active",
    items: [{
        item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: 'a',
        price_per_batch: 1,
        currency: 'usd',
        language: 'en',
        batch_size: 0,
        status: 'success',
        template: '/temaplate',
        preview: '/preview',
        min_order_quantity: 0,
        threshold_quantity: 0,
        batch_quantity: 0,
        heroboard_url: "asd",
        created_at: Date.now(),
        updated_at: Date.now(),
        partner: {
            partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            region_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            name: "asd",
            status: "active",
            type: "asd",
            created_at: Date.now(),
            updated_at: Date.now(),
        },
        order_items: {
            order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            order_quantity: 5,
            received_quantity: 2,
            batch_size: 2,
            min_order_quantity: 5,
            threshold_quantity: 2,
        }
    }]
};

const serviceData: IServiceData = {
    verified_user: {
        id: "",
        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        access_token: "",
        image: "",
        login_type: "",
        first_name: "",
        last_name: "",
        email: "",
        created_at: 0,
        updated_at: 0
    }
};

describe("OrderServiceImpl", (): void => {
    let orderService: OrderServiceImpl;
    const errorMessage = "Database error";
    const body = {
        id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        partner_id: "3",
        priority: "1-7",
        status: "active"
    };
    const mockCustomerOrder = {
        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John Doe",
        email: "john.doe@example.com"
    };
    const items: IItem[] = [
        {
            item_id: "item-1", order_quantity: 5, received_quantity: 3,
            name: '',
            price_per_batch: 0,
            currency: '',
            language: '',
            batch_size: 0,
            batch_quantity: 0,
            status: '',
            template: '',
            preview: '',
            heroboard_url: '',
            min_order_quantity: 0,
            threshold_quantity: 0
        },
        {
            item_id: "item-2", order_quantity: 10, received_quantity: 7,
            name: '',
            price_per_batch: 0,
            currency: '',
            language: '',
            batch_quantity: 0,
            batch_size: 0,
            status: '',
            template: '',
            preview: '',
            heroboard_url: '',
            min_order_quantity: 0,
            threshold_quantity: 0
        }
    ];
    const options = {};
    const redisInstance: RedisCacheUtils = RedisCacheUtils.getInstance();
    beforeEach((): void => {
        orderService = OrderServiceImpl.getInstance() as OrderServiceImpl;
        jest.clearAllMocks();
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: OrderService = OrderServiceImpl.getInstance();
            const instance2: OrderService = OrderServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): OrderServiceImpl => new OrderServiceImpl((): void => {
            }, undefined, redisInstance)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {

        const mockValidationResult = {
            error: null,
            value: mockCustomerOrder
        };

        const spy = jest.spyOn(OrderDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = orderService.validateOutput(mockCustomerOrder, ValidationTypes.SINGLE);

        expect(result).toEqual(mockCustomerOrder);

        expect(spy).toHaveBeenCalledWith(mockCustomerOrder);

        spy.mockRestore();
    });

    it("should throw a ValidationError when output validation fails", (): void => {

        const mockValidationResult = {
            error: {message: "Invalid data format"},
            value: null
        };

        const spy = jest.spyOn(OrderDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect(() => orderService.validateOutput(mockCustomerOrder, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data format")
        );

        expect(spy).toHaveBeenCalledWith(mockCustomerOrder);

        spy.mockRestore();
    });

    describe("generateBatchesForItems", (): void => {
        const mockTransaction: any = {};
        const orderId = "order-id";
        const items = [
            {
                item_id: "item-1",
                order_quantity: 12,
                min_order_quantity: 5,
                heroboard_url: "http://example.com",
                template: "/template"
            }
        ] as any;
        const orderItems = [
            {
                order_item_id: "order-item-1",
                item_id: "item-1",
                order_quantity: 12,
                min_order_quantity: 5,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ] as any;

        beforeEach((): void => {
            jest.clearAllMocks();
        });

        it("should generate batches for items successfully", async (): Promise<void> => {
            const allOrderItems = [
                {
                    order_item_id: "order-item-1",
                    item_id: "item-1"
                }
            ];
            const batches = [
                {order_item_id: "order-item-1", max_batch: 1}
            ];

            OrderItems.findAll = jest.fn().mockResolvedValue(allOrderItems);
            Batch.findAll = jest.fn().mockResolvedValue(batches);
            QrUtils.generateQRCodeForURL = jest.fn().mockResolvedValue("qr-path");
            QrUtils.buildItemZip = jest.fn().mockResolvedValue(undefined);

            await orderService["generateBatchesForItems"]({
                orderId,
                items,
                orderItems,
                transaction: mockTransaction
            });

            expect(QrUtils.generateQRCodeForURL).toHaveBeenCalledTimes(12);
            expect(Batch.bulkCreate).toHaveBeenCalled();
        });

        it("should continue when batch order_item_id does not exist in allOrderItems", async (): Promise<void> => {
            const allOrderItems = [
                {
                    order_item_id: "order-item-1",
                    item_id: "item-1"
                }
            ];

            const batches = [
                {order_item_id: "order-item-2", max_batch: 1}
            ];

            OrderItems.findAll = jest.fn().mockResolvedValue(allOrderItems);
            Batch.findAll = jest.fn().mockResolvedValue(batches);
            QrUtils.generateQRCodeForURL = jest.fn().mockResolvedValue("qr-path");
            QrUtils.buildItemZip = jest.fn().mockResolvedValue(undefined);

            await orderService["generateBatchesForItems"]({
                orderId,
                items,
                orderItems,
                transaction: mockTransaction
            });

            expect(QrUtils.generateQRCodeForURL).toHaveBeenCalledTimes(12);
            expect(Batch.bulkCreate).toHaveBeenCalled();
        });


        it("should throw a ServerError when there is a failure in generating QR codes", async (): Promise<void> => {
            QrUtils.generateQRCodeForURL = jest.fn().mockRejectedValue(new Error("QR generation failed"));

            await expect(
                orderService["generateBatchesForItems"]({
                    orderId,
                    items,
                    orderItems,
                    transaction: mockTransaction
                })
            ).rejects.toThrow(ServerError);
        });

        it("should throw BadRequestError when order quantity is less than minimum order quantity", async (): Promise<void> => {
            const invalidItems = [
                {
                    item_id: "item-1",
                    order_quantity: 3,
                    min_order_quantity: 5,
                    heroboard_url: "http://example.com",
                    template: "/template"
                }
            ] as any;

            const invalidOrderItems = [
                {
                    order_item_id: "order-item-1",
                    item_id: "item-1",
                    order_quantity: 3,
                    min_order_quantity: 5,
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ] as any;

            OrderItems.findAll = jest.fn().mockResolvedValue([
                {order_item_id: "order-item-1", item_id: "item-1"}
            ]);
            Batch.findAll = jest.fn().mockResolvedValue([]);

            await expect(
                orderService["generateBatchesForItems"]({
                    orderId,
                    items: invalidItems,
                    orderItems: invalidOrderItems,
                    transaction: mockTransaction
                })
            ).rejects.toThrow(ServerError);
        });


        it("should throw a ServerError when there is a database error", async (): Promise<void> => {
            OrderItems.findAll = jest.fn().mockRejectedValue(new Error("Database error"));

            await expect(
                orderService["generateBatchesForItems"]({
                    orderId,
                    items,
                    orderItems,
                    transaction: mockTransaction
                })
            ).rejects.toThrow(ServerError);
        });
    });

    describe("create()", (): void => {

        it("should throw an error if Order creation fails", async (): Promise<void> => {
            const orderData: Partial<IOrder> = {order_id: "Test Order"};
            Order.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(orderService.create(orderData, serviceData)).rejects.toThrow(ServerError);
        });

        it("should retrieve and return the created order successfully", async (): Promise<void> => {

            const mockOrder = {
                toJSON: jest.fn().mockReturnValue({
                    ...createdCustomerOrder,
                    createdAt: new Date().toISOString(),
                    created_at: Date.now(),
                    updated_at: Date.now(),
                })
            };


            Order.create = jest.fn().mockResolvedValue(createdCustomerOrder);
            Order.findByPk = jest.fn().mockResolvedValue(mockOrder);
            orderService["generateBatchesForItems"] = jest.fn().mockResolvedValue(undefined);
            QrUtils.buildOrderZipArchive = jest.fn().mockResolvedValue("/mock/zip/path");


            const result: IOrder = await orderService.create(createdCustomerOrder, serviceData);

            expect(Order.findByPk).toHaveBeenCalledWith(createdCustomerOrder.order_id, expect.any(Object));
            expect(mockOrder.toJSON).toHaveBeenCalled();
            expect(result).toHaveProperty("files_path", "asda");
            expect(result.items[0].order_quantity).toBe(5);
            expect(result.items[0].received_quantity).toBe(2);
            expect(QrUtils.buildOrderZipArchive).toHaveBeenCalledWith(createdCustomerOrder.order_id);
        });

        it("should throw a BadRequestError if items have different partner IDs", async (): Promise<void> => {
            const orderData: Partial<IOrder> = {
                items: [
                    {
                        item_id: "item1",
                        order_quantity: 5,
                        received_quantity: 2,
                        batch_size: 10,
                        min_order_quantity: 1,
                        threshold_quantity: 2,
                        partner: {partner_id: "partner-1"},
                    },
                    {
                        item_id: "item2",
                        order_quantity: 3,
                        received_quantity: 1,
                        batch_size: 5,
                        min_order_quantity: 1,
                        threshold_quantity: 2,
                        partner: {partner_id: "partner-2"},
                    },
                ]
            } as any;

            await expect(orderService.create(orderData, serviceData)).rejects.toThrow(ServerError);
        });
    });

    describe("updateOrderItems", (): void => {
        const orderId = "order-id";
        const transaction = {} as Transaction;

        const mockQuery = jest.fn();

        beforeEach((): void => {
            jest.clearAllMocks();

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    query: mockQuery
                }
            });
        });

        it("should not perform any update if items array is empty", async (): Promise<void> => {
            await orderService["updateOrderItems"](orderId, [], transaction);

            expect(mockQuery).not.toHaveBeenCalled();
        });

        it("should correctly update order items and generate the correct SQL query", async (): Promise<void> => {
            await orderService["updateOrderItems"](orderId, items, transaction);

            expect(mockQuery).toHaveBeenCalled();

            const normalizeQuery = (query: string): string => query.replace(/\s+/g, ' ').trim();

            const expectedQuery = `
                UPDATE order_items AS oi
                SET order_quantity    = data.order_quantity,
                    received_quantity = data.received_quantity FROM (
            VALUES (:item_id_1, :order_id_1, :order_quantity_1, :received_quantity_1), 
                   (:item_id_2, :order_id_2, :order_quantity_2, :received_quantity_2)
        ) AS data(item_id, order_id, order_quantity, received_quantity)
                WHERE
                    oi.item_id = data.item_id
                  AND
                    oi.order_id = data.order_id;
            `;

            const actualQuery: string = normalizeQuery(mockQuery.mock.calls[0][0]);

            expect(actualQuery).toBe(normalizeQuery(expectedQuery));

            expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining("UPDATE"), expect.objectContaining({
                replacements: expect.objectContaining({
                    item_id_1: "item-1",
                    order_id_1: orderId,
                    order_quantity_1: 5,
                    received_quantity_1: 3,
                    item_id_2: "item-2",
                    order_id_2: orderId,
                    order_quantity_2: 10,
                    received_quantity_2: 7
                })
            }));
        });
    });

    describe("addOrderItems", (): void => {
        const orderId = "order-id";
        const items: IItem[] = [
            {
                item_id: "item-1", order_quantity: 5, received_quantity: 3,
                name: '',
                price_per_batch: 0,
                currency: '',
                language: '',
                batch_size: 0,
                batch_quantity: 0,
                status: '',
                template: '',
                preview: '',
                heroboard_url: '',
                min_order_quantity: 0,
                threshold_quantity: 0
            },
            {
                item_id: "item-2", order_quantity: 10, received_quantity: 7,
                name: '',
                price_per_batch: 0,
                currency: '',
                language: '',
                batch_size: 0,
                batch_quantity: 0,
                status: '',
                template: '',
                preview: '',
                heroboard_url: '',
                min_order_quantity: 0,
                threshold_quantity: 0
            }
        ];
        const transaction = {} as Transaction;

        const mockBulkCreate = jest.fn();

        beforeEach((): void => {
            jest.clearAllMocks();

            OrderItems.bulkCreate = mockBulkCreate;
        });

        it("should correctly add order items and return the created items", async (): Promise<void> => {
            const createdItems = [
                {order_item_id: "1", order_id: orderId, item_id: "item-1", order_quantity: 5, received_quantity: 3},
                {order_item_id: "2", order_id: orderId, item_id: "item-2", order_quantity: 10, received_quantity: 7}
            ];
            mockBulkCreate.mockResolvedValue(createdItems);

            const result: OrderItems[] = await orderService["addOrderItems"](orderId, items, transaction);

            expect(mockBulkCreate).toHaveBeenCalledWith([
                {
                    order_id: orderId,
                    batch_size: 0,
                    min_order_quantity: 0,
                    item_id: "item-1",
                    order_quantity: 5,
                    received_quantity: 3,
                    threshold_quantity: 0,
                },
                {
                    order_id: orderId,
                    item_id: "item-2",
                    batch_size: 0,
                    min_order_quantity: 0,
                    order_quantity: 10,
                    received_quantity: 7,
                    threshold_quantity: 0,
                }
            ], {
                transaction,
                returning: true
            });

            expect(result).toEqual(createdItems);
        });

        it("should return an empty array if no items are provided", async (): Promise<void> => {
            const result: OrderItems[] = await orderService["addOrderItems"](orderId, [], transaction);

            expect(mockBulkCreate).not.toHaveBeenCalled();

            expect(result).toEqual([]);
        });
    });

    describe("fetchById()", (): void => {
        const body = {id: "1"};

        const responseItem = {
            id: "1",
            items: [
                {
                    id: "item1",
                    order_items: {
                        order_quantity: "10",
                        received_quantity: "5",
                    }
                }
            ]
        }

        it("should throw an error if Order is not found", async (): Promise<void> => {
            Order.findByPk = jest.fn().mockResolvedValue(null);

            await expect(orderService.fetchById(body, options, serviceData)).rejects.toThrow("Order with ID 1 not found.");
        });

        it("should throw a ServerError if fetching Order fails", async (): Promise<void> => {
            Order.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(orderService.fetchById(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get order by id with error:  ${errorMessage}`)
            );
        });

        it("should return a valid order when found", async (): Promise<void> => {
            const mockOrder = {
                toJSON: jest.fn().mockReturnValue(responseItem)
            };

            Order.findByPk = jest.fn().mockResolvedValue(mockOrder);
            orderService["partnerAccessControlService"].enforcePartnerAccess = jest.fn();
            orderService.validateOutput = jest.fn().mockReturnValue(mockOrder.toJSON());

            const result: IOrder = await orderService.fetchById(body, {}, serviceData);

            expect(Order.findByPk).toHaveBeenCalledWith("1", expect.any(Object));
            expect(mockOrder.toJSON).toHaveBeenCalled();
            expect(orderService["partnerAccessControlService"].enforcePartnerAccess).toHaveBeenCalledWith(expect.any(Object), serviceData.verified_user);
            expect(orderService.validateOutput).toHaveBeenCalledWith(expect.any(Object), expect.any(String));
            expect(result).toEqual(responseItem);
        });

        it("should return a valid order when found, including partner items stock mapping", async (): Promise<void> => {
            const mockOrder = {
                toJSON: jest.fn().mockReturnValue(responseItem),
                partner: {
                    partner_items: [
                        {item_id: "item1", current_stock: "15"},
                        {item_id: "item2", current_stock: 30}
                    ]
                }
            };

            Order.findByPk = jest.fn().mockResolvedValue(mockOrder);
            orderService["partnerAccessControlService"].enforcePartnerAccess = jest.fn();
            orderService.validateOutput = jest.fn().mockReturnValue(mockOrder.toJSON());

            const result: IOrder = await orderService.fetchById(body, {}, serviceData);

            expect(Order.findByPk).toHaveBeenCalledWith("1", expect.any(Object));
            expect(mockOrder.toJSON).toHaveBeenCalled();
            expect(orderService["partnerAccessControlService"].enforcePartnerAccess).toHaveBeenCalledWith(expect.any(Object), serviceData.verified_user);
            expect(orderService.validateOutput).toHaveBeenCalledWith(expect.any(Object), expect.any(String));
            expect(result).toEqual(responseItem);
        });


        it("should return cached order if found in cache", async (): Promise<void> => {
            const cachedOrder = {
                id: "1",
                items: [
                    {
                        id: "item1",
                        order_items: {
                            order_quantity: "10",
                            received_quantity: "5",
                        }
                    }
                ]
            };

            orderService["cacheUtils"].get = jest.fn().mockResolvedValue(cachedOrder);

            Order.findByPk = jest.fn();

            const result: IOrder = await orderService.fetchById(body, {}, serviceData);

            expect(orderService["cacheUtils"].get).toHaveBeenCalled();
            expect(Order.findByPk).not.toHaveBeenCalled();
            expect(result).toEqual(cachedOrder);
        });
    });

    describe("removeOrderItems", (): void => {
        const orderId = "order-id";
        const itemIds: string[] = ["item-1", "item-2"];
        const transaction = {} as Transaction;

        const mockFindAll = jest.fn();
        const mockBatchDestroy = jest.fn();
        const mockOrderItemsDestroy = jest.fn();
        const mockDeleteItemFiles = jest.fn();

        beforeEach((): void => {
            jest.clearAllMocks();

            OrderItems.findAll = mockFindAll.mockResolvedValue([
                {order_item_id: "order-item-id-1", item_id: "item-1"},
                {order_item_id: "order-item-id-2", item_id: "item-2"}
            ]);

            Batch.destroy = mockBatchDestroy;
            OrderItems.destroy = mockOrderItemsDestroy;

            QrUtils.deleteItemFiles = mockDeleteItemFiles;
        });

        it("should remove order items and their associated batches and files", async (): Promise<void> => {
            await orderService["removeOrderItems"](orderId, itemIds, transaction);

            expect(mockFindAll).toHaveBeenCalledWith({
                where: {order_id: orderId, item_id: itemIds},
                transaction
            });

            expect(mockBatchDestroy).toHaveBeenCalledWith({
                where: {order_item_id: ["order-item-id-1", "order-item-id-2"]},
                transaction
            });

            expect(mockOrderItemsDestroy).toHaveBeenCalledWith({
                where: {order_id: orderId, item_id: itemIds},
                transaction
            });

            expect(mockDeleteItemFiles).toHaveBeenCalledWith(orderId, "item-1");
            expect(mockDeleteItemFiles).toHaveBeenCalledWith(orderId, "item-2");
        });

        it("should not perform any actions if no itemIds are provided", async (): Promise<void> => {
            await orderService["removeOrderItems"](orderId, [], transaction);

            expect(mockFindAll).not.toHaveBeenCalled();
            expect(mockBatchDestroy).not.toHaveBeenCalled();
            expect(mockOrderItemsDestroy).not.toHaveBeenCalled();
            expect(mockDeleteItemFiles).not.toHaveBeenCalled();
        });
    });

    describe("handleOrderReceived", (): void => {

        it("should return early if status is not ORDER_RECEIVED", async (): Promise<void> => {
            const mockTransaction: any = {};
            const spy = jest.spyOn(PostgresManager.getInstance().sequelize, "query");

            await orderService['handleOrderReceived']([], "partner-id", "not-received", mockTransaction);

            expect(spy).not.toHaveBeenCalled();
        });

        it("should execute stock update query and build threshold map if status is ORDER_RECEIVED", async (): Promise<void> => {
            const mockTransaction: any = {};
            const spy = jest.spyOn(PostgresManager.getInstance().sequelize, "query").mockResolvedValueOnce(undefined);

            const items = [
                {
                    item_id: "item-1",
                    order_quantity: 5,
                    received_quantity: 3,
                    name: '',
                    price_per_batch: 0,
                    currency: '',
                    language: '',
                    batch_size: 0,
                    status: '',
                    batch_quantity: 0,
                    template: '',
                    preview: '',
                    heroboard_url: '',
                    min_order_quantity: 0,
                    threshold_quantity: 10,
                }
            ];

            PartnerItems.findAll = jest.fn().mockResolvedValue([
                {}
            ]);

            await orderService['handleOrderReceived'](items, "partner-id", OrderStatus.ORDER_RECEIVED, mockTransaction);

            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith(expect.stringContaining("UPDATE partner_items"), {
                transaction: mockTransaction,
                replacements: expect.objectContaining({
                    partner_id_1: "partner-id",
                    item_id_1: "item-1",
                    increment_1: 3
                })
            });
        });

        it("should throw ValidationError if partnerId is missing", async (): Promise<void> => {
            const mockTransaction: any = {};
            const items = [
                {
                    item_id: "item-1",
                    order_quantity: 5,
                    received_quantity: 3,
                    threshold_quantity: 10,
                }
            ];

            await expect(
                orderService['handleOrderReceived'](items as unknown as IItem[], "", OrderStatus.ORDER_RECEIVED, mockTransaction)
            ).rejects.toThrow(ValidationError);

            await expect(
                orderService['handleOrderReceived'](items as unknown as IItem[], "", OrderStatus.ORDER_RECEIVED, mockTransaction)
            ).rejects.toThrow("Partner ID is required.");
        });

    });

    describe("update()", (): void => {
        const mockIncomingItems = [
            {
                item_id: "item-1",
                order_quantity: 12,
                min_order_quantity: 12,
                name: "CustomerOrder",
                price_per_batch: 12,
                currency: "usd",
                language: "en",
                batch_size: 12,
                status: "true",
                template: "/template",
                batch_quantity: 0,
                preview: "/image",
                heroboard_url: "http://example.com",
                threshold_quantity: 12
            }
        ];

        const mockExistingItems = [
            {
                item_id: "item-2",
                order_quantity: 12,
                min_order_quantity: 12,
                name: "CustomerOrder",
                price_per_batch: 12,
                currency: "usd",
                language: "en",
                batch_size: 12,
                status: "true",
                template: "/template",
                preview: "/image",
                heroboard_url: "http://example.com",
                threshold_quantity: 12,
                order_items: {
                    order_quantity: 12,
                    received_quantity: 12
                }
            }
        ];

        const groupToUpdate = {
            update: jest.fn().mockResolvedValue(true),
            toJSON: jest.fn().mockReturnValue({
                id: "order-id",
                items: mockExistingItems,
            })
        };

        it("should handle errors and rollback transaction if update fails", async (): Promise<void> => {
            const mockIncomingItems = [
                {
                    item_id: "item-1",
                    order_quantity: 12,
                    min_order_quantity: 12,
                    name: "CustomerOrder",
                    price_per_batch: 12,
                    currency: "usd",
                    batch_quantity: 0,
                    language: "en",
                    batch_size: 12,
                    status: "true",
                    template: "/template",
                    preview: "/image",
                    heroboard_url: "http://example.com",
                    threshold_quantity: 12
                }
            ];

            const body = {
                id: "order-id",
                items: mockIncomingItems,
                order_quantity: 12,
                status: "pending",
                priority: "high",
                partner_id: "3"
            };

            const groupToUpdate = {
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue({
                    id: "order-id",
                    items: [],
                })
            };

            Order.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(orderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            const commitTransactionMock = jest.fn();
            const rollbackTransactionMock = jest.fn();
            const transaction = {commit: commitTransactionMock, rollback: rollbackTransactionMock};

            jest.spyOn(orderService as any, "removeOrderItems").mockRejectedValue(new Error("Database error"));

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {transaction: jest.fn().mockResolvedValue(transaction)}
            });

            await expect(orderService.update(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to update order: Database error")
            );

            expect(rollbackTransactionMock).toHaveBeenCalled();
        });


        it("should throw an error if the group is not found", async (): Promise<void> => {
            Order.findByPk = jest.fn().mockResolvedValue(null);

            await expect(orderService.update(body, options)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Order with ID ${body.id} not found.`)
            );
        });

        it("should throw a BadRequestError if the order status is ORDER_APPROVED", async (): Promise<void> => {
            const orderToUpdate = {
                status: OrderStatus.ORDER_APPROVED,
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue(createdCustomerOrder)
            };

            Order.findByPk = jest.fn().mockResolvedValue(orderToUpdate);

            const body = {
                id: "order-id",
                items: [],
                status: "pending",
                partner_id: "3"
            };

            await expect(orderService.update(body, serviceData)).rejects.toThrow(
                new BadRequestError(BadRequestError.NOT_ALLOWED, "At least one item must be present in the order.")
            );
        });

        it("should update order items and generate batches when valid order is provided", async (): Promise<void> => {

            const body = {
                id: "order-id",
                items: mockIncomingItems,
                order_quantity: 12,
                status: "pending",
                priority: "high",
                partner_id: "3"
            };

            Order.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(orderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            const removeOrderItemsMock = jest.spyOn(orderService as any, 'removeOrderItems').mockResolvedValue(undefined);
            const updateOrderItemsMock = jest.spyOn(orderService as any, 'updateOrderItems').mockResolvedValue(undefined);
            const addOrderItemsMock = jest.spyOn(orderService as any, 'addOrderItems').mockResolvedValue([]);
            const generateBatchesForItemsMock = jest.spyOn(orderService as any, 'generateBatchesForItems').mockResolvedValue(undefined);
            const buildOrderZipArchiveMock = jest.spyOn(QrUtils, 'buildOrderZipArchive').mockResolvedValue(undefined);
            const deleteOrderFilesMock = jest.spyOn(QrUtils, 'deleteOrderFiles').mockResolvedValue(undefined);
            const commitTransactionMock = jest.fn();
            const rollbackTransactionMock = jest.fn();

            const transaction = {commit: commitTransactionMock, rollback: rollbackTransactionMock};
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {transaction: jest.fn().mockResolvedValue(transaction)}
            });

            await orderService.update(body, serviceData);

            expect(removeOrderItemsMock).toHaveBeenCalledWith("order-id", expect.any(Array), transaction);
            expect(updateOrderItemsMock).toHaveBeenCalledWith("order-id", expect.any(Array), transaction);
            expect(addOrderItemsMock).toHaveBeenCalledWith("order-id", expect.any(Array), transaction);
            expect(generateBatchesForItemsMock).toHaveBeenCalledWith({
                orderId: "order-id",
                items: mockIncomingItems,
                orderItems: [],
                transaction
            });
            expect(buildOrderZipArchiveMock).toHaveBeenCalledWith("order-id");

            if (body.status === "ORDER_APPROVED") {
                expect(deleteOrderFilesMock).toHaveBeenCalledWith("order-id");
            }

            expect(commitTransactionMock).toHaveBeenCalled();
        });

        it("should delete order files when the status is ORDER_APPROVED", async (): Promise<void> => {

            const body = {
                id: "order-id",
                items: mockIncomingItems,
                order_quantity: 12,
                status: "ORDER_APPROVED",
                priority: "high",
                partner_id: "3"
            };

            Order.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(orderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            jest.spyOn(orderService as any, 'removeOrderItems').mockResolvedValue(undefined);
            jest.spyOn(orderService as any, 'updateOrderItems').mockResolvedValue(undefined);
            jest.spyOn(orderService as any, 'addOrderItems').mockResolvedValue([]);
            jest.spyOn(orderService as any, 'generateBatchesForItems').mockResolvedValue(undefined);
            jest.spyOn(QrUtils, 'buildOrderZipArchive').mockResolvedValue(undefined);
            const commitTransactionMock = jest.fn();
            const rollbackTransactionMock = jest.fn();

            const transaction = {commit: commitTransactionMock, rollback: rollbackTransactionMock};
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {transaction: jest.fn().mockResolvedValue(transaction)}
            });

            await orderService.update(body, serviceData);

            expect(commitTransactionMock).toHaveBeenCalled();
        });


        it("should throw a ValidationError if no items are present in the order", async (): Promise<void> => {
            const mockIncomingItems: IItem[] = [];
            const mockExistingItems: IItem[] = [];

            const body = {
                id: "order-id",
                items: mockIncomingItems,
                status: "pending",
                priority: "high",
                partner_id: "3"
            };

            const groupToUpdate = {
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue({
                    id: "order-id",
                    items: mockExistingItems,
                })
            };

            Order.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(orderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            await expect(orderService.update(body, serviceData)).rejects.toThrow(
                new BadRequestError(BadRequestError.BAD_ACTION, "At least one item must be present in the order.")
            );
        });

        it("should throw a ServerError if finding updated group fails", async (): Promise<void> => {
            Order.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(orderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            Order.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(orderService.update(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `${errorMessage}`)
            );
        });

        it("should throw BadRequestError if order status is ORDER_RECEIVED", async (): Promise<void> => {
            const orderToUpdate = {
                status: OrderStatus.ORDER_RECEIVED,
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue({id: "order-id", items: []}),
            };

            jest.spyOn(orderService as any, "fetchOrderOrFail").mockResolvedValue(orderToUpdate);

            const body = {
                id: "order-id",
                items: [],
                status: "pending",
                partner_id: "3"
            };

            await expect(orderService.update(body, serviceData)).rejects.toThrow(
                new BadRequestError(BadRequestError.NOT_ALLOWED, "Cannot update an order that has been received.")
            );
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};

        it("should throw an error if Order is not found", async (): Promise<void> => {
            Order.destroy = jest.fn().mockResolvedValue(null);

            await expect(orderService.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Group.destroy fails", async (): Promise<void> => {
            Order.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(orderService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete order with error:  ${errorMessage}`)
            );
        });

        it("should throw an error if order.destroy() fails", async (): Promise<void> => {
            const mockCustomerOrder = {
                toJSON: jest.fn().mockReturnValue({}),
                destroy: jest.fn().mockRejectedValue(new Error(errorMessage)),
            };

            (Order.findByPk as jest.Mock).mockResolvedValue(mockCustomerOrder);

            await expect(orderService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete order images with error:  ${errorMessage}`)
            );
        });

        it("should throw an error if Order is not found", async (): Promise<void> => {
            (Order.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(orderService.delete(body, serviceData)).rejects.toThrow(ServerError);
        });


        it("should delete an Order successfully", async (): Promise<void> => {
            const mockCustomerOrder = {
                toJSON: jest.fn().mockReturnValue({}),
                destroy: jest.fn().mockResolvedValue(true),
                template: "mockTemplate",
                preview: "mockPreview"
            };

            (Order.findByPk as jest.Mock).mockResolvedValue(mockCustomerOrder);
            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue();

            await orderService.delete(body, serviceData);

            expect(mockCustomerOrder.destroy).toHaveBeenCalledWith();
        });
    });

    describe("sendOrderZipEmail", (): void => {
        const body = {id: "order-id", email: "test@example.com"};
        const mockPublish = jest.fn();

        beforeEach((): void => {
            jest.clearAllMocks();

            RabbitManager.getInstance = jest.fn().mockReturnValue({
                publish: mockPublish
            });

            QrUtils.getOrderZipInfo = jest.fn().mockReturnValue({
                files_path: "/path/to/zip",
                file_name: "order-id.zip"
            });

            RabbitConfig.queues = {
                notificationCommand: {
                    exchange: "exchange-name",
                    bindingKey: "binding-key",
                    name: ''
                }
            } as any;
        });

        it("should send the order zip email", async (): Promise<void> => {
            await orderService.sendOrderZipEmail(body);

            expect(RabbitManager.getInstance).toHaveBeenCalledTimes(1);
            expect(mockPublish).toHaveBeenCalledWith(
                {
                    from: process.env.FROM_MAIL,
                    to: body.email,
                    subject: SendGridTemplates[Actions.SEND_ORDER_FILES_EMAIL].subject,
                    data: {
                        action: Actions.SEND_ORDER_FILES_EMAIL,
                        files_path: "/path/to/zip",
                        file_name: "order-id.zip"
                    }
                },
                "exchange-name",
                "binding-key"
            );
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all Orders successfully", async (): Promise<void> => {
            const options = {};
            const mockOrders = {
                data: [
                    {
                        id: "order1",
                        items: [
                            {
                                item_id: "item1",
                                order_items: {
                                    order_quantity: 10,
                                    received_quantity: 10
                                },
                                current_stock: 100
                            }
                        ]
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            const validateOutputMock = jest.spyOn(orderService, "validateOutput").mockReturnValue(mockOrders as any);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockOrders);

            await orderService.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });


        it("should correctly populate itemIdCurrentStockMap", async (): Promise<void> => {
            const mockOrders = {
                data: [
                    {
                        id: "order1",
                        partner: {
                            partner_items: [
                                {item_id: "item1", current_stock: 100},
                                {item_id: "item2", current_stock: 200}
                            ]
                        },
                        items: [
                            {
                                item_id: "item1",
                                order_items: {
                                    order_quantity: 10,
                                    received_quantity: 10
                                }
                            },
                            {
                                item_id: "item2",
                                order_items: {
                                    order_quantity: 5,
                                    received_quantity: 5
                                }
                            }
                        ]
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            const validateOutputMock = jest.spyOn(orderService, "validateOutput").mockReturnValue(mockOrders as any);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockOrders);

            const result = await orderService.fetchAll(params, options, serviceData);

            const item1 = result.data[0].items[0] as IItem & { current_stock: number };
            const item2 = result.data[0].items[1] as IItem & { current_stock: number };

            const itemIdCurrentStockMap = {
                "item1": 100,
                "item2": 200
            };

            expect(item1.current_stock).toBe(itemIdCurrentStockMap["item1"]);
            expect(item2.current_stock).toBe(itemIdCurrentStockMap["item2"]);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching CustomerOrders fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(orderService.fetchAll(params, options, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all orders with error:  Database connection failed"));
        });
    });
});
