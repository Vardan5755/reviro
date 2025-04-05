import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import CustomerOrder from '@config/db/models/CustomerOrder';
import CustomerOrderItems from '@config/db/models/CustomerOrderItems';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {CustomerOrderService} from '@modules/fulfillment-service/services/customer-order/CustomerOrderService';
import {
    CustomerOrderServiceImpl
} from '@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl';
import {ICustomerOrder} from '@modules/fulfillment-service/services/customer-order/io/ICustomerOrder';
import {
    CustomerOrderDataValidator
} from '@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator';
import {IItem} from '@modules/fulfillment-service/services/item/io/IItem';
import {FileUtils} from '@utils/image/FileUtils';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {Transaction} from 'sequelize';
import {BadRequestError} from '@errors/BadRequestError';

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@utils/image/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@config/db/models/CustomerOrder", () => {
    const customerOrder = {
        customer_order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        location_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        priority: "1-7",
        status: "active",
        items: [{
            item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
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
            customer_order_items: {
                order_quantity: 12
            }
        }]
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...customerOrder,
            dataValues: {
                ...customerOrder
            },
            toJSON: jest.fn().mockReturnValue({
                ...customerOrder
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customerOrder
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customerOrder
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
                        ...customerOrder
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/CustomerOrderItems", () => {
    const itemCustomerOrder = {
        customer_order_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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

jest.mock("@config/db/PostgresManager", () => {
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            })
        }
    };
});

const createdCustomerOrder = {
    customer_order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    location_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    priority: "1-7",
    status: "active",
    items: [{
        item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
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
        threshold_quantity: 12
    }]
};

const serviceData: IServiceData = {
    verified_user: {
        id: "",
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

describe("CustomerOrderServiceImpl", (): void => {
    let customerOrderService: CustomerOrderServiceImpl;
    const errorMessage = "Database error";
    const body = {
        id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        partner_id: "3",
        priority: "1-7",
        status: "active",
        items: [{
            item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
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
            threshold_quantity: 12
        }]
    };
    const options = {};

    beforeEach((): void => {
        customerOrderService = CustomerOrderServiceImpl.getInstance() as CustomerOrderServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: CustomerOrderService = CustomerOrderServiceImpl.getInstance();
            const instance2: CustomerOrderService = CustomerOrderServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): CustomerOrderServiceImpl => new CustomerOrderServiceImpl((): void => {
            })).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockCustomerOrder = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            email: "john.doe@example.com"
        };

        const mockValidationResult = {
            error: null,
            value: mockCustomerOrder
        };

        const spy = jest.spyOn(CustomerOrderDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = customerOrderService.validateOutput(mockCustomerOrder, ValidationTypes.SINGLE);

        expect(result).toEqual(mockCustomerOrder);

        expect(spy).toHaveBeenCalledWith(mockCustomerOrder);

        spy.mockRestore();
    });

    it("should throw a ValidationError when output validation fails", (): void => {
        const mockCustomerOrder = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            email: "john.doe@example.com"
        };

        const mockValidationResult = {
            error: {message: "Invalid data format"},
            value: null
        };

        const spy = jest.spyOn(CustomerOrderDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect(() => customerOrderService.validateOutput(mockCustomerOrder, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data format")
        );

        expect(spy).toHaveBeenCalledWith(mockCustomerOrder);

        spy.mockRestore();
    });

    describe("create()", (): void => {

        it("should create a customer order successfully", async (): Promise<void> => {
            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            const result: ICustomerOrder = await customerOrderService.create({
                ...createdCustomerOrder
            });

            expect(CustomerOrder.create).toHaveBeenCalled();

            expect(result).toEqual(createdCustomerOrder);
        });

        it("should throw an error if CustomerOrder creation fails", async (): Promise<void> => {
            const CustomerOrderData: Partial<ICustomerOrder> = {customer_order_id: "Test CustomerOrder"};
            CustomerOrder.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(customerOrderService.create(CustomerOrderData)).rejects.toThrow(ServerError);
        });
    });

    describe("addOrderItems", (): void => {
        const customerOrderId = "customer-order-id";
        const items: IItem[] = [
            {
                item_id: "item-1", order_quantity: 5, received_quantity: 3,
                name: '',
                price_per_batch: 0,
                currency: '',
                language: '',
                batch_size: 0,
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

            CustomerOrderItems.bulkCreate = mockBulkCreate;
        });

        it("should correctly add order items and return the created items", async (): Promise<void> => {
            const createdItems = [
                {
                    order_item_id: "1",
                    order_id: customerOrderId,
                    item_id: "item-1",
                    order_quantity: 10,
                    received_quantity: 3
                },
                {
                    order_item_id: "2",
                    order_id: customerOrderId,
                    item_id: "item-2",
                    order_quantity: 10,
                    received_quantity: 7
                }
            ];
            mockBulkCreate.mockResolvedValue(createdItems);

            const result: CustomerOrderItems[] = await customerOrderService["addCustomerOrderItems"](customerOrderId, items, transaction);

            expect(mockBulkCreate).toHaveBeenCalledWith([
                {
                    customer_order_id: customerOrderId,
                    item_id: "item-1",
                    order_quantity: 5,
                },
                {
                    customer_order_id: customerOrderId,
                    item_id: "item-2",
                    order_quantity: 10,
                }
            ], {
                transaction,
                returning: true
            });

            expect(result).toEqual(createdItems);
        });

        it("should return an empty array if no items are provided", async (): Promise<void> => {
            const result: CustomerOrderItems[] = await customerOrderService["addCustomerOrderItems"](customerOrderId, [], transaction);

            expect(mockBulkCreate).not.toHaveBeenCalled();

            expect(result).toEqual([]);
        });
    });

    describe("removeOrderItems", (): void => {
        const customerOrderId = "customer-order-id";
        const itemIds: string[] = ["item-1", "item-2"];
        const transaction = {} as Transaction;

        const mockOrderItemsDestroy = jest.fn();

        beforeEach((): void => {
            jest.clearAllMocks();

            CustomerOrderItems.destroy = mockOrderItemsDestroy;
        });

        it("should remove order items and their associated batches and files", async (): Promise<void> => {
            await customerOrderService["removeCustomerOrderItems"](customerOrderId, itemIds, transaction);

            expect(mockOrderItemsDestroy).toHaveBeenCalledWith({
                where: {customer_order_id: customerOrderId, item_id: itemIds},
                transaction
            });
        });

        it("should not perform any actions if no itemIds are provided", async (): Promise<void> => {
            await customerOrderService["removeCustomerOrderItems"](customerOrderId, [], transaction);

            expect(mockOrderItemsDestroy).not.toHaveBeenCalled();
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if CustomerOrder is not found", async (): Promise<void> => {
            const body = {id: "1"};
            CustomerOrder.findByPk = jest.fn().mockResolvedValue(null);

            await expect(customerOrderService.fetchById(body, options, serviceData)).rejects.toThrow("CustomerOrder with ID 1 not found.");
        });

        it("should fetch a CustomerOrder by ID successfully", async (): Promise<void> => {
            const mockCustomerOrder = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    name: "Test CustomerOrder",
                    items: []
                })
            };

            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);
            CustomerOrder.findByPk = jest.fn().mockResolvedValue(mockCustomerOrder);

            await customerOrderService.fetchById(body, options, serviceData);

            expect(CustomerOrder.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching CustomerOrder fails", async (): Promise<void> => {
            CustomerOrder.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(customerOrderService.fetchById(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get customerOrder by id with error:  ${errorMessage}`)
            );
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};

        it("should throw an error if CustomerOrder is not found", async (): Promise<void> => {
            CustomerOrder.destroy = jest.fn().mockResolvedValue(null);

            await expect(customerOrderService.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Group.destroy fails", async (): Promise<void> => {
            CustomerOrder.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(customerOrderService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete customer order with error:  ${errorMessage}`)
            );
        });

        it("should delete an CustomerOrder successfully", async (): Promise<void> => {
            const mockCustomerOrder = {
                toJSON: jest.fn().mockReturnValue({}),
                destroy: jest.fn().mockResolvedValue(true),
                template: "mockTemplate",
                preview: "mockPreview"
            };

            (CustomerOrder.findByPk as jest.Mock).mockResolvedValue(mockCustomerOrder);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await customerOrderService.delete(body, serviceData);

            expect(mockCustomerOrder.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if CustomerOrder.findByPk fails", async (): Promise<void> => {
            (CustomerOrder.findByPk as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(customerOrderService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete customer order with error:  Database error`)
            );
        });

        it("should throw an error if CustomerOrder is not found", async (): Promise<void> => {
            (CustomerOrder.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(customerOrderService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Customer Order with ID ${body.id} not found.`)
            );
        });
    });

    describe("update()", (): void => {
        const groupToUpdate = {
            update: jest.fn().mockResolvedValue(true),
            toJSON: jest.fn().mockReturnValue(createdCustomerOrder)
        };

        it("should throw an error if the group is not found", async (): Promise<void> => {
            CustomerOrder.findByPk = jest.fn().mockResolvedValue(null);

            await expect(customerOrderService.update(body, options)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Customer order with ID ${body.id} not found.`)
            );
        });

        it("should throw a ServerError if updating the group fails", async (): Promise<void> => {
            const groupToUpdate = {
                update: jest.fn().mockRejectedValue(new Error(errorMessage)),
                toJSON: jest.fn().mockReturnValue(createdCustomerOrder)
            };

            CustomerOrder.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            await expect(customerOrderService.update(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update customer order: ${errorMessage}`)
            );
        });

        it("should successfully update a group without roles", async (): Promise<void> => {
            CustomerOrder.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);
            jest.spyOn(customerOrderService as any, "getValidatedCustomerOrderWithItems").mockResolvedValue(createdCustomerOrder);

            const result: ICustomerOrder = await customerOrderService.update(body, serviceData);

            expect(groupToUpdate.update).toHaveBeenCalledWith(
                {status: body.status, priority: body.priority, partner_id: "3"},
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdCustomerOrder);
        });

        it("should successfully update a group with roles", async (): Promise<void> => {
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
                    preview: "/image",
                    heroboard_url: "http://example.com",
                    threshold_quantity: 12
                },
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
                    threshold_quantity: 12
                }
            ];

            CustomerOrder.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);
            jest.spyOn(customerOrderService as any, "getValidatedCustomerOrderWithItems").mockResolvedValue(createdCustomerOrder);
            CustomerOrderItems.destroy = jest.fn().mockResolvedValue(true);
            CustomerOrderItems.bulkCreate = jest.fn().mockResolvedValue(true);

            const result: ICustomerOrder = await customerOrderService.update({
                ...body,
                items: mockIncomingItems
            }, serviceData);

            expect(groupToUpdate.update).toHaveBeenCalledWith(
                {status: body.status, priority: body.priority, partner_id: "3"},
                {transaction: expect.anything()}
            );

            expect(CustomerOrderItems.destroy).toHaveBeenCalled();

            expect(CustomerOrderItems.bulkCreate).toHaveBeenCalledWith(
                [
                    {customer_order_id: body.id, item_id: "item-1", order_quantity: 12,},
                    {customer_order_id: body.id, item_id: "item-2", order_quantity: 12,}
                ],
                expect.objectContaining({
                    transaction: expect.objectContaining({
                        commit: expect.any(Function),
                        rollback: expect.any(Function)
                    }),
                    returning: true
                })
            );

            expect(result).toEqual(createdCustomerOrder);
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

            CustomerOrder.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            await expect(customerOrderService.update(body, serviceData)).rejects.toThrow(
                new BadRequestError(BadRequestError.BAD_ACTION, "At least one item must be present in the order.")
            );
        });

        it("should throw a ServerError if finding updated group fails", async (): Promise<void> => {
            CustomerOrder.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            CustomerOrder.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(customerOrderService.update(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `${errorMessage}`)
            );
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const mockPaginate = {
            data: [],
            count: 0,
            page: 1,
            totalPages: 0
        };
        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all CustomerOrders successfully", async (): Promise<void> => {
            const options = {};
            const mockUser = {
                data: [
                    {
                        customer_order_id: "some-id",
                        items: [
                            {
                                item_id: "item-1",
                                name: "Item A",
                                customer_order_items: {
                                    order_quantity: 5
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

            const validateOutputMock = jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(createdCustomerOrder);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await customerOrderService.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching CustomerOrders fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(customerOrderService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<ICustomerOrder>);

            const result: IPaginatedResult<ICustomerOrder> = await customerOrderService.fetchAll(params, options, serviceData);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                CustomerOrder,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching CustomerOrders fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(customerOrderService.fetchAll(params, options, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all customer order with error:  Database connection failed"));
        });
    });
});
