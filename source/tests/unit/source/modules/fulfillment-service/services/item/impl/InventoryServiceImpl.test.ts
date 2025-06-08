import {SupportedCurrency} from '@common/io/enum/Currency';
import {SupportedLanguage} from '@common/io/enum/Language';
import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Item from '@config/db/models/Item';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {InventoryServiceImpl} from '@modules/fulfillment-service/services/item/impl/InventoryServiceImpl';
import {IFlattenedInventoryItem, IItem, IItemFetchParams} from '@modules/fulfillment-service/services/item/io/IItem';
import {ItemDataValidator} from '@modules/fulfillment-service/services/item/validator/ItemDataValidator';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {InventoryService} from "@modules/fulfillment-service/services/item/InventoryService";
import PartnerItems from "@config/db/models/PartnerItems";
import {RedisCacheUtils} from "../../../../../../../../utils/cache/RedisCacheUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Item", () => {
    const item = {
        item_id: "123",
        name: "name",
        price_per_batch: 1,
        currency: SupportedCurrency.EUR,
        language: SupportedLanguage.GERMAN,
        batch_size: 3,
        status: "true",
        is_out_of_stock: false,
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
    batch_quantity: 0,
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

describe("InventoryServiceImpl", (): void => {
    let itemService: InventoryServiceImpl;
    const redisInstance: RedisCacheUtils = RedisCacheUtils.getInstance();
    beforeEach((): void => {
        itemService = InventoryServiceImpl.getInstance() as InventoryServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: InventoryService = InventoryServiceImpl.getInstance();
            const instance2: InventoryService = InventoryServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): InventoryServiceImpl => new InventoryServiceImpl((): void => {
            }, undefined, redisInstance)).toThrow(InstantiationError);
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

    describe("fetchInventoryByIds", (): void => {
        it("should return flattened inventory items for valid ids", async (): Promise<void> => {
            const params: IItemFetchParams = {
                ids: ['380efe7c-5fb3-4b62-a955-7d3f96b983cd::380efe7c-5fb3-4b62-a955-7d3f96b983cd']
            };

            const mockItems = [
                {
                    item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    name: 'Item 123',
                    price_per_batch: 0,
                    currency: 'usd',
                    language: 'eg',
                    batch_size: 0,
                    status: 'active',
                    template: '/image',
                    preview: '/image',
                    is_out_of_stock: false,
                    heroboard_url: '/url',
                    min_order_quantity: 1,
                    threshold_quantity: 1,
                    partners: [
                        {
                            partner_item: {current_stock: 10},
                            region: {
                                region_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                                iso: "asa",
                                currency_code: "as",
                                name: 'Region A',
                                currency_name: "usd",
                                phone: "as",
                                created_at: 0,
                                updated_at: 0
                            },
                            partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                            name: "asa",
                            status: "active",
                            type: "type",
                            created_at: 0,
                            updated_at: 0
                        }
                    ],
                    created_at: 0,
                    updated_at: 0
                }
            ];

            Item.findAll = jest.fn().mockResolvedValue(
                mockItems.map(item => {
                    return {
                        ...item,
                        toJSON: jest.fn().mockReturnValue(item)
                    };
                })
            );

            const expectedOutput = [
                {
                    item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    name: 'Item 123',
                    partner: {
                        region: {
                            region_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                            iso: "asa",
                            currency_code: "as",
                            name: 'Region A',
                            currency_name: "usd",
                            phone: "as",
                            created_at: 0,
                            updated_at: 0
                        },
                        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "asa",
                        status: "active",
                        type: "type",
                        created_at: 0,
                        updated_at: 0
                    } as any,
                    current_stock: 10,
                    price_per_batch: 0,
                    is_out_of_stock: false,
                    currency: 'usd',
                    language: 'eg',
                    batch_size: 0,
                    status: 'active',
                    template: '/image',
                    preview: '/image',
                    heroboard_url: '/url',
                    min_order_quantity: 1,
                    threshold_quantity: 1,
                    created_at: 0,
                    updated_at: 0
                }
            ];

            const result: IFlattenedInventoryItem = await itemService.fetchInventoryByIds(params, {}, serviceData);
            expect(result).toEqual(expectedOutput);
        });

        it("should return an empty object when no ids are provided", async (): Promise<void> => {
            const params: IItemFetchParams = {ids: []};
            const serviceData: IServiceData = {
                verified_user: {
                    id: 'user123',
                    access_token: '',
                    image: '',
                    login_type: '',
                    first_name: '',
                    last_name: '',
                    email: '',
                    created_at: 0,
                    updated_at: 0
                }
            };

            const result = await itemService.fetchInventoryByIds(params, {}, serviceData);
            expect(result).toEqual({});
        });

        it("should throw a ServerError if the database query fails", async (): Promise<void> => {
            const params: IItemFetchParams = {ids: ['123']};
            const serviceData: IServiceData = {
                verified_user: {
                    id: 'user123',
                    access_token: '',
                    image: '',
                    login_type: '',
                    first_name: '',
                    last_name: '',
                    email: '',
                    created_at: 0,
                    updated_at: 0
                }
            };

            Item.findAll = jest.fn().mockRejectedValue(new Error('Database query failed'));

            await expect(itemService.fetchInventoryByIds(params, {}, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all items with error: Database query failed"));
        });

        it("should return cached inventory if cache exists", async (): Promise<void> => {
            const params: IItemFetchParams = {
                ids: ['380efe7c-5fb3-4b62-a955-7d3f96b983cd::380efe7c-5fb3-4b62-a955-7d3f96b983cd']
            };

            const cachedInventory: IFlattenedInventoryItem = [
                {
                    item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    name: 'Cached Item',
                    partner: {
                        region: {
                            region_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                            iso: "asa",
                            currency_code: "as",
                            name: 'Region A',
                            currency_name: "usd",
                            phone: "as",
                            created_at: 0,
                            updated_at: 0
                        },
                        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "asa",
                        status: "active",
                        type: "type",
                        created_at: 0,
                        updated_at: 0
                    } as any,
                    current_stock: 10,
                    price_per_batch: 0,
                    is_out_of_stock: false,
                    currency: 'usd',
                    language: 'eg',
                    batch_size: 0,
                    status: 'active',
                    template: '/image',
                    preview: '/image',
                    heroboard_url: '/url',
                    min_order_quantity: 1,
                    threshold_quantity: 1,
                    created_at: 0,
                    updated_at: 0
                }
            ] as unknown as IFlattenedInventoryItem;

            jest.spyOn(itemService["cacheUtils"], 'get').mockResolvedValue(cachedInventory);

            Item.findAll = jest.fn();

            const result: IFlattenedInventoryItem = await itemService.fetchInventoryByIds(params, {}, serviceData);

            expect(result).toEqual(cachedInventory);
            expect(Item.findAll).not.toHaveBeenCalled();
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const mockPaginate = {
            data: [
                {
                    item: {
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
                        threshold_quantity: 5
                    },
                    current_stock: 3,
                    partner: {
                        partner_id: "123",
                        region: {name: "Region A"}
                    }
                }
            ],
            count: 1,
            page: 1,
            totalPages: 1
        };

        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all Items successfully", async (): Promise<void> => {
            const options = {};
            const mockItem = {
                data: [
                    {
                        item: {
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
                            threshold_quantity: 5
                        },
                        current_stock: 3,
                        partner: {
                            partner_id: "123",
                            region: {name: "Region A"}
                        }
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

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockItem);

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
                PartnerItems,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({
                    where: expect.anything(),
                    include: expect.any(Array)
                })
            );
        });

        it("should skip partner items with missing item field", async (): Promise<void> => {
            const mockPaginateWithMissingItem = {
                data: [
                    {
                        item: null,
                        current_stock: 3,
                        partner: {
                            partner_id: "123",
                            region: {name: "Region A"}
                        }
                    },
                    {
                        item: {
                            item_id: "456",
                            name: "Valid Item",
                            price_per_batch: 2,
                            currency: SupportedCurrency.EUR,
                            language: SupportedLanguage.GERMAN,
                            batch_size: 5,
                            status: "true",
                            template: "/image",
                            preview: "/image",
                            heroboard_url: "http://example.com",
                            min_order_quantity: 2,
                            threshold_quantity: 3
                        },
                        current_stock: 4,
                        partner: {
                            partner_id: "456",
                            region: {name: "Region B"}
                        }
                    }
                ],
                count: 2,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginateWithMissingItem);

            const validateOutputMock = jest.spyOn(itemService, "validateOutput").mockReturnValue(mockPaginateWithMissingItem as unknown as IPaginatedResult<IItem>);

            const result: IPaginatedResult<IFlattenedInventoryItem> = await itemService.fetchAll(params, {}, serviceData);

            expect(validateOutputMock).toHaveBeenCalled();
            expect(result.data.length).toBe(1);
            expect(result.data[0].item_id).toBe("456");
        });

        it("should throw a ServerError if fetching Items fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(itemService.fetchAll(params, options, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all items with error: Database connection failed"));
        });
    });
});
