import {SupportedCurrency} from '@common/io/enum/Currency';
import {SupportedLanguage} from '@common/io/enum/Language';
import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Item from '@config/db/models/Item';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {ItemServiceImpl} from '@modules/fulfillment-service/services/item/impl/ItemServiceImpl';
import {IItem} from '@modules/fulfillment-service/services/item/io/IItem';
import {ItemService} from '@modules/fulfillment-service/services/item/ItemService';
import {ItemDataValidator} from '@modules/fulfillment-service/services/item/validator/ItemDataValidator';
import {FileUtils} from '@utils/image/FileUtils';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import PartnerItems from "@config/db/models/PartnerItems";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@utils/image/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@config/db/models/Item", () => {
    const item = {
        item_id: "123",
        name: "name",
        price_per_batch: 1,
        currency: SupportedCurrency.EUR,
        language: SupportedLanguage.GERMAN,
        batch_size: 3,
        status: "true",
        template: "/image",
        preview: "/image",
        heroboard_url: "http://example.com",
        min_order_quantity: 1,
        threshold_quantity: 1,
        partner_id: "user123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...item,
            dataValues: {
                ...item
            },
            toJSON: jest.fn().mockReturnValue({
                ...item
            })
        }),
        count: jest.fn().mockResolvedValue(0),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...item
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...item
            })
        }),
        destroy: jest.fn().mockReturnValue({
            item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...item
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/PartnerItems", () => {
    const partnerItem = {
        partner_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        item_id: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...partnerItem,
            dataValues: {
                ...partnerItem
            },
            toJSON: jest.fn().mockReturnValue({
                ...partnerItem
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

const createdItem = {
    item_id: "123",
    name: "name",
    price_per_batch: 1,
    currency: SupportedCurrency.EUR,
    language: SupportedLanguage.GERMAN,
    batch_size: 3,
    status: "true",
    template: "/image",
    preview: "/image",
    heroboard_url: "http://example.com",
    min_order_quantity: 1,
    threshold_quantity: 1,
    partner_id: "user123",
    created_at: Date.now(),
    updated_at: Date.now()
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

describe("ItemServiceImpl", (): void => {
    let itemService: ItemServiceImpl;
    const errorMessage = "Database error";
    const body = {
        id: "1"

    };
    const options = {};

    beforeEach((): void => {
        itemService = ItemServiceImpl.getInstance() as ItemServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: ItemService = ItemServiceImpl.getInstance();
            const instance2: ItemService = ItemServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): ItemServiceImpl => new ItemServiceImpl((): void => {
            })).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockItem = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: null,
            value: mockItem
        };

        const spy = jest.spyOn(ItemDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = itemService.validateOutput(mockItem, ValidationTypes.SINGLE);

        expect(result).toEqual(mockItem);

        expect(spy).toHaveBeenCalledWith(mockItem);

        spy.mockRestore();
    });

    it("should throw a ValidationError when output validation fails", (): void => {
        const mockItem = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: {message: "Invalid data format"},
            value: null
        };

        const spy = jest.spyOn(ItemDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect(() => itemService.validateOutput(mockItem, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data format")
        );

        expect(spy).toHaveBeenCalledWith(mockItem);

        spy.mockRestore();
    });

    describe("create()", (): void => {

        it("should create a item successfully", async (): Promise<void> => {
            jest.spyOn(itemService, "validateOutput").mockReturnValue(createdItem);

            const result: IItem = await itemService.create({
                ...itemService,
                partners: []
            });

            expect(Item.create).toHaveBeenCalled();

            expect(result).toEqual(createdItem);
        });

        it("should throw an error if Item creation fails", async (): Promise<void> => {
            const ItemData: Partial<IItem> = {item_id: "Test Item"};
            Item.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(itemService.create(ItemData)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if Item is not found", async (): Promise<void> => {
            const body = {id: "1"};
            Item.findByPk = jest.fn().mockResolvedValue(null);

            await expect(itemService.fetchById(body, options, serviceData)).rejects.toThrow("Item with ID 1 not found.");
        });

        it("should fetch a Item by ID successfully", async (): Promise<void> => {
            const mockItem = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    name: "Test item"
                })
            };
            jest.spyOn(itemService, "validateOutput").mockReturnValue(createdItem);
            Item.findByPk = jest.fn().mockResolvedValue(mockItem);

            await itemService.fetchById(body, options, serviceData);

            expect(Item.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching Item fails", async (): Promise<void> => {
            Item.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(itemService.fetchById(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get item by id with error:  ${errorMessage}`)
            );
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};

        it("should delete an item successfully", async (): Promise<void> => {
            const mockItem = {
                toJSON: jest.fn().mockReturnValue({}),
                destroy: jest.fn().mockResolvedValue(true),
                template: "mockTemplate",
                preview: "mockPreview"
            };

            (Item.findByPk as jest.Mock).mockResolvedValue(mockItem);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await itemService.delete(body, serviceData);

            expect(FileUtils.deleteImage).toHaveBeenCalled();
            expect(mockItem.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if item is not found", async (): Promise<void> => {
            Item.findByPk = jest.fn().mockResolvedValue(null);

            await expect(itemService.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should handle error during item destruction and throw a ServerError with the correct message", async (): Promise<void> => {
            const mockItem = {
                toJSON: jest.fn().mockReturnValue({}),
                destroy: jest.fn().mockRejectedValue(new Error("Failed to destroy item")),
                template: "mockTemplate",
                preview: "mockPreview"
            };

            Item.findByPk = jest.fn().mockResolvedValue(mockItem);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            const mockError = new Error("Failed to destroy item");
            mockItem.destroy = jest.fn().mockRejectedValue(mockError);

            const expectedErrorMessage = `Failed to delete item images with error:  ${mockError.message}`;

            await expect(itemService.delete(body, serviceData)).rejects.toThrow(ServerError);
            await expect(itemService.delete(body, serviceData)).rejects.toThrow(
                expect.objectContaining({
                    message: expectedErrorMessage,
                    code: ServerError.INTERNAL
                })
            );

            expect(FileUtils.deleteImage).toHaveBeenCalled();
            expect(mockItem.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if finding the item fails", async (): Promise<void> => {
            const errorMessage = "Database connection error";
            Item.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(itemService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete item with error:  ${errorMessage}`)
            );
        });
    });

    describe("update()", (): void => {
        const body: Partial<IItem> = {
            id: "1",
            item_id: "1"
        };

        it("should update an Item successfully", async (): Promise<void> => {
            const mockItem = {
                id: "1",
                item_id: "1",
                update: jest.fn().mockResolvedValue([
                    1,
                    [body]
                ]),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            (Item.findByPk as jest.Mock).mockResolvedValue(mockItem);

            jest.spyOn(itemService, "validateOutput").mockReturnValue(body as IItem);

            await itemService.update(body, serviceData);

            expect(mockItem.update).toHaveBeenCalled();
            expect(mockItem.toJSON).toHaveBeenCalled();
        });

        it("should throw an error if Item update fails", async (): Promise<void> => {
            const mockItem = {
                id: "1",
                item_id: "1",
                update: jest.fn().mockRejectedValue(new Error("Update failed")),
                toJSON: jest.fn().mockReturnValue({}),
                reload: jest.fn().mockResolvedValue(true)
            };

            (Item.findByPk as jest.Mock).mockResolvedValue(mockItem);

            await expect(itemService.update(body, serviceData)).rejects.toThrow(ServerError);
            await expect(itemService.update(body, serviceData)).rejects.toThrow("Failed to update item: Update failed");
        });

        it("should successfully update a group with roles", async (): Promise<void> => {
            const mockIncomingRoles = [
                {
                    partner_id: "partner-1",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                },
                {
                    partner_id: "partner-2",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                }
            ];

            const groupToUpdate = {
                id: body.id,
                name: body.name,
                description: body.description,
                partners: [
                    {partner_id: "role-3"},
                    {partner_id: "role-4"}
                ],
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name,
                    description: body.description,
                    partners: [
                        {partner_id: "role-3"},
                        {partner_id: "role-4"}
                    ]
                })
            };

            Item.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            jest.spyOn(itemService, "validateOutput").mockReturnValue(createdItem);

            PartnerItems.destroy = jest.fn().mockResolvedValue(true);
            PartnerItems.bulkCreate = jest.fn().mockResolvedValue(true);

            const result: IItem = await itemService.update({
                ...body,
                partners: mockIncomingRoles as any
            }, serviceData);

            expect(PartnerItems.destroy).toHaveBeenCalledWith({
                where: {item_id: body.id, partner_id: ["role-3", "role-4"]},
                transaction: expect.anything()
            });

            expect(PartnerItems.bulkCreate).toHaveBeenCalledWith(
                [
                    {item_id: body.id, partner_id: "partner-1"},
                    {item_id: body.id, partner_id: "partner-2"}
                ],
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdItem);
        });


        it("should throw an error if Item with the given id is not found", async (): Promise<void> => {
            const body: Partial<IItem> = {id: "1"};

            (Item.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(itemService.update(body, serviceData)).rejects.toThrow(ServerError);
            await expect(itemService.update(body, serviceData)).rejects.toThrow("Item with ID 1 not found.");
        });

        it("should throw an error if Item.findByPk fails", async (): Promise<void> => {
            const mockError = new Error("Database error during findByPk");
            (Item.findByPk as jest.Mock).mockRejectedValue(mockError);

            await expect(itemService.update(body, serviceData)).rejects.toThrow(ServerError);
            await expect(itemService.update(body, serviceData)).rejects.toThrow("Failed to update permission with error:  Database error during findByPk");
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const mockPaginate = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };
        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all Items successfully", async (): Promise<void> => {
            const options = {};
            const mockUser = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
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

            const validateOutputMock = jest.spyOn(itemService, "validateOutput").mockReturnValue(createdItem);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await itemService.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching Items fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(itemService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IItem>);

            const result: IPaginatedResult<IItem> = await itemService.fetchAll(params, options, serviceData);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Item,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching Items fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(itemService.fetchAll(params, options, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all items with error:  Database connection failed"));
        });
    });
});
