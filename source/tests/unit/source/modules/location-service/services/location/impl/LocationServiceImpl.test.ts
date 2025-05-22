import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Customer from '@config/db/models/Customer';
import Location from '@config/db/models/Location';
import {RabbitManager} from '@config/rabbit/RabbitManager';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {ILocation, ILocationBulkSelf} from '@modules/location-service/services/io/ILocation';
import {LocationServiceImpl} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {LocationService} from '@modules/location-service/services/location/LocationService';
import {LocationDataValidator} from '@modules/location-service/services/location/validator/LocationDataValidator';
import {TemplateServiceImpl} from '@modules/location-service/services/template/impl/TemplateServiceImpl';
import {IShipping} from '@modules/payment-service/services/io/IShipping';
import {ReviewServiceImpl} from '@modules/review-service/services/impl/ReviewServiceImpl';
import {CustomerServiceImpl} from '@modules/user-service/services/customer/impl/CustomerServiceImpl';
import {ICustomer} from '@modules/user-service/services/io/ICustomer';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {ValidationResult} from 'joi';
import {FindOptions} from 'sequelize';
import {ItemServiceImpl} from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import {PartnerServiceImpl} from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import {
    CustomerOrderServiceImpl
} from "@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl";
import {SocketManager} from "@config/messaging/socket/SocketManager";
import {PostgresManager} from "@config/db/PostgresManager";
import {OrderStatus} from "@modules/fulfillment-service/services/order/io/IOrder";
import {FileUtils} from "@utils/image/FileUtils";
import {CacheKeys} from "@common/io/enum/CacheKeys";
import {StripeServiceImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";

jest.mock("@utils/pagination/app/PaginationUtils", () => ({
    PaginationUtils: {
        prepareFetchOptions: jest.fn(() => ({
            paginationParams: {limit: 1, offset: 0},
            filters: {}
        })),
        paginate: jest.fn(() => ({
            data: [
                {
                    partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"
                }
            ],
            count: 1,
            pages: {
                current: 1,
                hasNext: true,
                hasPrev: false,
                next: 1,
                prev: 1,
                total_pages: 3,
                total_items: 3
            },
            page: 1
        }))
    }
}));

jest.mock("@config/db/models/Location", () => {
    const location = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        is_initial_fetch: true,
        place_id: "place123",
        name: "name123",
        heroboard_name: "heroboard_name123",
        google_id: "google123",
        slug: "slug123",
        is_heroboard_active: true,
        image: "image_url",
        created_at: 1741705220080,
        updated_at: 1741705220080
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...location,
            dataValues: {
                ...location
            },
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        destroy: jest.fn().mockReturnValue({
            location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...location
                    })
                }
            ]
        ]),
        bulkCreate: jest.fn().mockResolvedValue([
            {
                ...location,
                dataValues: {
                    ...location
                },
                toJSON: jest.fn().mockReturnValue({
                    ...location
                })
            }
        ])
    };
});

jest.mock("@config/db/models/Company", () => {
    const company = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        website: "https://businesssolutions.com",
        nature_of_business: "Business",
        size: "size2",
        image: "bbb",
        name: "Example Company",
        address: "123 Main St, City, Country",
        created_at: 1733555396353,
        updated_at: 1733555396353
    };

    return {
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...company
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

jest.mock("@config/db/models/Billing");

jest.mock("@config/db/models/CustomerOrder", () => {
    const customerOrder = {
        customer_order_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        priority: "asas",
        status: "asaas",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...customerOrder
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customerOrder
            })
        }),
    };
});

jest.mock("@config/axios/AxiosManager", () => {
    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn() as jest.Mock<Promise<any>, [string, any?]>
                }
            })
        }
    };
});

jest.mock("@config/db/models/CustomerOrderItems", () => {
    const customerOrderItems = {
        customer_order_item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_order_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        order_quantity: 12,
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...customerOrderItems
            })
        })
    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

jest.mock("node-cron", () => ({
    schedule: jest.fn(() => ({
        stop: jest.fn(),
    })),
}));


jest.mock("@modules/location-service/services/location/validator/LocationDataValidator", () => ({
    LocationDataValidator: {
        outputValidate: jest.fn(),
        outputArrayValidate: jest.fn(),
        outputAttributesValidate: jest.fn(),
        locationOnboardingSchema: jest.fn(),
        outputSchema: {allow: jest.fn(() => "mocked-schema")},
        locationSignupSchema: {
            validate: jest.fn(() => ({error: null, value: {}})),
            keys: jest.fn(() => "mocked-keys"),
        }
    }
}));

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            update: jest.fn(),
            fetchByEmail: jest.fn()
        })
    }
}));

const createdLocation = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    is_initial_fetch: true,
    place_id: "place123",
    name: "name123",
    heroboard_name: "heroboard_name123",
    google_id: "google123",
    slug: "slug123",
    is_heroboard_active: true,
    image: "image_url",
    created_at: 1741705220080,
    updated_at: 1741705220080
};

describe("LocationServiceImpl", (): void => {
    let locationService: LocationServiceImpl;

    beforeEach((): void => {
        locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: LocationService = LocationServiceImpl.getInstance();
            const instance2: LocationService = LocationServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): LocationServiceImpl => new LocationServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    it("should throw a ValidationError if validation fails", (): void => {
        const invalidLocation = {};
        const validationErrorMessage = "Invalid location data";

        const originalValidateMethod: (data: {}) => ValidationResult = LocationDataValidator.outputValidate;

        jest.spyOn(LocationDataValidator, "outputValidate").mockReturnValue({
            error: {
                message: validationErrorMessage,
                name: "ValidationError",
                isJoi: false,
                details: [],
                annotate: function (): string {
                    throw new Error("Function not implemented.");
                },
                _original: undefined
            },
            value: null
        });

        expect((): void => {
            locationService.validateOutput(invalidLocation, ValidationTypes.SINGLE);
        }).toThrow(ValidationError);
        expect((): void => {
            locationService.validateOutput(invalidLocation, ValidationTypes.SINGLE);
        }).toThrow(new ValidationError(ValidationError.OUTPUT, validationErrorMessage));

        LocationDataValidator.outputValidate = originalValidateMethod;
    });

    it("should return the validated location when validation passes", (): void => {
        const validLocation = {name: "Test Location"};
        const expectedValidatedLocation = {...validLocation, validated: true};

        const mockValidationResult = {
            error: null,
            value: expectedValidatedLocation
        };

        const originalValidateMethod: (data: {}) => ValidationResult = LocationDataValidator.outputValidate;

        jest.spyOn(LocationDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = locationService.validateOutput(validLocation, ValidationTypes.SINGLE);

        expect(result).toEqual(expectedValidatedLocation);
        expect(LocationDataValidator.outputValidate).toHaveBeenCalledWith(validLocation);

        LocationDataValidator.outputValidate = originalValidateMethod;
    });

    describe("updateAssociatedEntities()", (): void => {
        let locationService: LocationServiceImpl;
        let mockUpdatedLocation: Location;
        let mockShipping: IShipping;
        let mockUpdatedValues: Partial<ILocation>;
        let mockOptions: FindOptions;

        beforeEach((): void => {
            locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;

            mockUpdatedLocation = {
                location_id: "1",
                company_id: "company1",
                customer_id: "customer1",
                subscription: {update: jest.fn()} as any,
                shipping: {update: jest.fn()} as any,
                reload: jest.fn(),
                image: "existing_image_url",
                $create: jest.fn()
            } as any;

            mockShipping = {
                location_id: "1",
                company_id: "company1",
                customer_id: "customer1"
            } as IShipping;

            mockUpdatedValues = {image: "updated_image_url"};

            mockOptions = {transaction: "transaction_mock"} as any;
        });

        it("should create subscription and shipping if they do not exist", async (): Promise<void> => {
            mockUpdatedLocation.shipping = null;

            await locationService["updateAssociatedEntities"](mockUpdatedLocation, mockShipping, mockUpdatedValues, mockOptions);

            expect(mockUpdatedLocation.$create).toHaveBeenCalledWith(
                "shipping",
                expect.objectContaining({
                    location_id: mockUpdatedLocation.location_id,
                    company_id: mockUpdatedLocation.company_id,
                    customer_id: mockUpdatedLocation.customer_id,
                    ...mockShipping
                }),
                expect.anything()
            );
        });

        it("should update shipping if it exists", async (): Promise<void> => {
            mockUpdatedLocation.shipping = {
                update: jest.fn().mockResolvedValue([
                    1,
                    [mockShipping]
                ])
            } as any;

            await locationService["updateAssociatedEntities"](
                mockUpdatedLocation,
                mockShipping,
                mockUpdatedValues,
                mockOptions
            );

            expect(mockUpdatedLocation.shipping.update).toHaveBeenCalledWith(
                mockShipping,
                expect.objectContaining({
                    transaction: mockOptions.transaction
                })
            );
        });

        it("should throw an error if the update fails", async (): Promise<void> => {
            mockUpdatedLocation.shipping.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(locationService["updateAssociatedEntities"](mockUpdatedLocation, mockShipping, mockUpdatedValues, mockOptions))
                .rejects
                .toThrow(ServerError);

            await expect(locationService["updateAssociatedEntities"](mockUpdatedLocation, mockShipping, mockUpdatedValues, mockOptions))
                .rejects
                .toThrow("Failed to update location associated entities with error:  Update failed");
        });
    });

    describe('checkSlugsAndPlaceIdsUniqueness', (): void => {

        it('should throw a ValidationError if duplicate slugs are found in the input', async (): Promise<void> => {
            const locations: ILocation[] = [
                {slug: 'slug123'},
                {slug: 'slug123'},
                {slug: 'slug456'}
            ] as any;

            Location.findAll = jest.fn().mockResolvedValue([]);

            await expect(locationService["checkSlugsAndPlaceIdsUniqueness"](locations))
                .rejects
                .toThrow(new ValidationError(
                    ValidationError.DUPLICATE_ENTRY,
                    'Duplicate slugs found in input: slug123',
                    ['slug'],
                    {resource: 'Location', conflicts: ['slug123']}
                ));
        });

        it('should throw a ValidationError if slugs already exist in the database', async (): Promise<void> => {
            const locations: ILocation[] = [
                {slug: 'slug123'},
                {slug: 'slug789'}
            ] as any;

            const mockLocations = [{slug: 'slug123'}];
            Location.findAll = jest.fn().mockResolvedValue(mockLocations);

            await expect(locationService["checkSlugsAndPlaceIdsUniqueness"](locations))
                .rejects
                .toThrow(new ValidationError(
                    ValidationError.DUPLICATE_ENTRY,
                    "Duplicate place_ids found in input: ",
                    ['place_ids'],
                    {resource: 'Location', conflicts: ['slug123']}
                ));
        });

        it('should not throw any errors if all slugs are unique', async (): Promise<void> => {
            const locations: ILocation[] = [
                {slug: 'slug123', place_id: 'place123'},
                {slug: 'slug456', place_id: 'place456'}
            ] as any;

            Location.findAll = jest.fn().mockResolvedValue([])

            await expect(locationService["checkSlugsAndPlaceIdsUniqueness"](locations)).resolves.not.toThrow();
        });

    });

    describe("adjustLocationsMidSubscription", (): void => {
        it("should throw an error if adjustLocationsMidSubscription fails", async (): Promise<void> => {
            const mockLocation = {
                image: "image.jpg",
                company_id: "company123",
                destroy: jest.fn().mockResolvedValue(undefined)
            };

            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);
            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue(undefined);

            const adjustMock = jest
                .spyOn(StripeServiceImpl.getInstance(), "adjustLocationsMidSubscription")
                .mockRejectedValue(new Error("Stripe error"));

            await expect(locationService.delete({id: "1"})).rejects.toThrow(ServerError);
            await expect(locationService.delete({id: "1"})).rejects.toThrow("Failed to adjust locations mid subscription with error:  Stripe error");

            expect(adjustMock).toHaveBeenCalledWith("company123", -1, []);
        });

    });

    describe("create()", (): void => {
        it("should create a location successfully", async (): Promise<void> => {
            (Location.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue({
                    customer_id: "test_customer_id",
                    company_id: "test_company_id",
                    locations: [createdLocation]
                })
            });
            jest.spyOn(TemplateServiceImpl.getInstance(), "fetchByLocationId").mockResolvedValue({
                web: [
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ],
                physical: [
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ]
            });

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            jest.spyOn(ReviewServiceImpl.getInstance(), 'initiateFetchReviewsJob').mockResolvedValue();
            const mockPublish = jest.fn();
            const mockGetInstance = jest.fn().mockReturnValue({
                publish: mockPublish
            });

            jest.spyOn(RabbitManager, "getInstance").mockImplementation(mockGetInstance);
            jest.spyOn(locationService as any, "adjustLocationsMidSubscription").mockResolvedValue(true);
            jest.spyOn(locationService as any, "checkSlugsAndPlaceIdsUniqueness").mockResolvedValue(undefined);

            Location.findAll = jest.fn().mockResolvedValue([createdLocation])

            const result: ILocation[] = await locationService.create({
                customer_id: "test_customer_id",
                company_id: "test_company_id",
                locations: [createdLocation]
            });

            expect(Location.bulkCreate).toHaveBeenCalled();
            expect(result).toEqual(createdLocation);
        });

        it("should create a location successfully and trigger review job if DISABLE_CRON is not true", async (): Promise<void> => {
            process.env.DISABLE_CRON = "false";

            (Location.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue({
                    customer_id: "test_customer_id",
                    company_id: "test_company_id",
                    locations: [createdLocation]
                })
            });

            jest.spyOn(TemplateServiceImpl.getInstance(), "fetchByLocationId").mockResolvedValue({
                web: [
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ],
                physical: [
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ]
            });

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            const mockPublish = jest.fn();
            const mockGetInstance = jest.fn().mockReturnValue({
                publish: mockPublish
            });

            Location.findAll = jest.fn().mockResolvedValue([createdLocation])
            jest.spyOn(locationService as any, "checkSlugsAndPlaceIdsUniqueness").mockResolvedValue(undefined);
            jest.spyOn(RabbitManager, "getInstance").mockImplementation(mockGetInstance);

            const mockInitiateFetchReviewsJob = jest.fn();
            jest.spyOn(ReviewServiceImpl.getInstance(), "initiateFetchReviewsJob").mockImplementation(mockInitiateFetchReviewsJob);

            const result: ILocation[] = await locationService.create({
                customer_id: "test_customer_id",
                company_id: "test_company_id",
                locations: [createdLocation]
            });

            expect(Location.bulkCreate).toHaveBeenCalled();
            expect(result).toEqual(createdLocation);
            expect(mockInitiateFetchReviewsJob).toHaveBeenCalledWith([createdLocation]);
        });

        it("should throw an error if location creation fails", async (): Promise<void> => {
            const mockLocation = {
                slug: "Test Company",
                shipping: {}
            };

            const locationData = {
                customer_id: "test_customer_id",
                company_id: "test_company_id",
                locations: [mockLocation]
            } as unknown as ILocation;

            jest.spyOn(locationService as any, "checkSlugsAndPlaceIdsUniqueness").mockResolvedValue(undefined);
            jest.spyOn(Location, "bulkCreate").mockRejectedValue(new Error("Creation failed"));

            await expect(locationService.create(locationData)).rejects.toThrow(ServerError);
        });

        it("should rollback transaction and throw ServerError if adjustLocationsMidSubscription fails", async (): Promise<void> => {
            const mockTransaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            };

            const mockSequelize = {
                transaction: jest.fn().mockResolvedValue(mockTransaction)
            };

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: mockSequelize
            } as any);

            jest.spyOn(Location, "bulkCreate").mockResolvedValue([{
                toJSON: () => createdLocation
            }] as any);

            jest.spyOn(locationService as any, "checkSlugsAndPlaceIdsUniqueness").mockResolvedValue(undefined);

            jest.spyOn(locationService as any, "adjustLocationsMidSubscription").mockRejectedValue(new Error("Adjust failed"));

            const locationData = {
                customer_id: "test_customer_id",
                company_id: "test_company_id",
                locations: [createdLocation]
            };

            await expect(locationService.create(locationData)).rejects.toThrow(ServerError);
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it("debug fetchByLocationId call", async (): Promise<void> => {
            jest.spyOn(Location, "bulkCreate").mockResolvedValue([{
                location_id: "loc123",
                toJSON: () => createdLocation
            }] as any);

            jest.spyOn(locationService as any, "checkSlugsAndPlaceIdsUniqueness").mockResolvedValue(undefined);

            jest.spyOn(locationService as any, "adjustLocationsMidSubscription").mockResolvedValue(undefined);

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            const fetchSpy = jest.spyOn(TemplateServiceImpl.getInstance(), "fetchByLocationId").mockImplementation(async () => {
                return {web: [], physical: []};
            });

            jest.spyOn(PostgresManager.getInstance().sequelize, "transaction").mockResolvedValue(null);

            await locationService.create({
                customer_id: "test_customer",
                company_id: "test_company",
                locations: [{
                    location_id: "loc123",
                    place_id: '',
                    google_id: '',
                    name: '',
                    slug: '',
                    heroboard_name: '',
                    is_heroboard_active: false,
                    is_initial_fetch: false
                }]
            }, {});

            expect(fetchSpy).toHaveBeenCalledWith({location_id: "loc123"});
            expect(fetchSpy).toHaveBeenCalledTimes(1);

            jest.clearAllMocks();
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};
        const mockLocation = {image: "image.jpg", destroy: jest.fn()};

        it("should throw an error if location retrieval fails", async (): Promise<void> => {
            Location.findByPk = jest.fn().mockRejectedValue(new Error("Database error"));

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
            await expect(locationService.delete(body)).rejects.toThrow("Failed to delete location with error:  Database error");
        });

        it("should delete a location successfully", async (): Promise<void> => {
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            jest.spyOn(locationService as any, "adjustLocationsMidSubscription").mockResolvedValue(undefined);

            await locationService.delete(body);

            expect(mockLocation.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if deletion fails", async (): Promise<void> => {
            const mockLocationWithDestroy = {
                image: "image.jpg",
                destroy: jest.fn().mockRejectedValue(new Error("Destroy error"))
            };

            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocationWithDestroy);
            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue(undefined);
            jest.spyOn(locationService as any, "adjustLocationsMidSubscription").mockResolvedValue(undefined);

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
            await expect(locationService.delete(body)).rejects.toThrow("Failed to delete customer images with error:  Destroy error");
        });

        it("should throw an error if location is not found", async (): Promise<void> => {
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
        });
    });

    describe("publishCustomerOnboardedEvent", (): void => {
        it("should throw a ServerError if publishing the customer onboarded event fails", async (): Promise<void> => {
            const mockCustomer: ICustomer = {
                customer_id: "test_customer_id",
                email: "test@example.com",
                first_name: "John",
                last_name: "Doe",
                gender: "male",
                title: "reviro"
            } as ICustomer;
            const mockAccessToken = "mockAccessToken";

            const mockPublish = jest.fn().mockRejectedValue(new Error("Rabbit publish error"));

            jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
                publish: mockPublish
            } as any);

            await expect(locationService["publishCustomerOnboardedEvent"](mockCustomer, mockAccessToken))
                .rejects
                .toThrow(ServerError);

            await expect(locationService["publishCustomerOnboardedEvent"](mockCustomer, mockAccessToken))
                .rejects
                .toThrow("Failed to publish customer onboarded event: Rabbit publish error");

            expect(mockPublish).toHaveBeenCalled();
        });
    });

    describe("update()", (): void => {
        const body: Partial<ILocation> = {
            location_id: "1",
            slug: "Updated Location"
        };

        it("should update a location successfully", async (): Promise<void> => {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await locationService.update(body);

            expect(Location.findByPk).toHaveBeenCalled();

            expect(mockLocation.update).toHaveBeenCalled();
        });

        it("should throw an error if location update fails", async (): Promise<void> => {
            Location.findByPk = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if location is not found", async (): Promise<void> => {
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });
    });

    describe("createSelf()", (): void => {
        let locationService: LocationServiceImpl;

        const mockCustomer: ICustomer = {
            customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            first_name: "John",
            last_name: "Doe",
            title: "John Doe",
            email: "john.doe@example.com",
            gender: "male",
            customer_call_date: 123,
            landline_number: "reviro",
            phone_number: "077777777",
            source_of_client: "reviro",
            stripe_account: "reviro",
            responsible_sales_agent: "reviro",
            business_goals: ["reviro"],
            lead_id: "12344",
            created_at: Date.now(),
            updated_at: Date.now(),
            companies: [
                {
                    company_id: "company1",
                    name: "",
                    stripe_account: "",
                    created_at: 0,
                    updated_at: 0,
                    stripe_subscription_id: "",
                    payment_method_last_4: "",
                    payment_method_type: ""
                }
            ]
        };

        const body: ILocationBulkSelf = {
            email: "test@example.com",
            locations: [
                {location_id: "location1", slug: "slug1"},
                {location_id: "location2", slug: "slug2"}
            ]
        };

        beforeEach((): void => {
            locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;
        });

        it("should create locations successfully when valid data is provided", async (): Promise<void> => {
            const mockUpdate = jest.fn().mockResolvedValue([1]);

            jest.spyOn(Customer, "findByPk").mockResolvedValue({
                ...mockCustomer,
                update: mockUpdate,
                toJSON: jest.fn().mockReturnValue(mockCustomer)
            } as any);

            const mockLocation = [
                {
                    location_id: "location1",
                    slug: "slug1",
                    toJSON: jest.fn().mockReturnValue({location_id: "location1", slug: "slug1"})
                },
                {
                    location_id: "location2",
                    slug: "slug2",
                    toJSON: jest.fn().mockReturnValue({location_id: "location2", slug: "slug2"})
                }
            ] as any;

            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomer);
            jest.spyOn(Location, "bulkCreate").mockResolvedValue(mockLocation);
            jest.spyOn(locationService, "validateOutput").mockReturnValue(mockLocation);

            const mockPublish = jest.fn().mockResolvedValue(undefined);
            jest.spyOn(RabbitManager, 'getInstance').mockReturnValue({
                publish: mockPublish
            } as any);

            const mockItems = {
                data: [
                    {item_id: "item1", min_order_quantity: 5},
                    {item_id: "item2", min_order_quantity: 3}
                ]
            };
            jest.spyOn(ItemServiceImpl.getInstance(), "fetchAll").mockResolvedValue(mockItems as any);

            const mockPartners = {
                data: [
                    {partner_id: "partner1"}
                ]
            };
            jest.spyOn(PartnerServiceImpl.getInstance(), "fetchAll").mockResolvedValue(mockPartners as any);

            jest.spyOn(CustomerOrderServiceImpl.getInstance(), "create").mockResolvedValue(mockPartners as any);

            mockCustomer.companies = [
                {
                    company_id: "company1",
                    subscription: {
                        start_date: 12312312312
                    }
                } as any
            ];

            jest.spyOn(SocketManager.getInstance(), "broadcast").mockImplementation((): void => {
            });

            const fakeTransaction = {
                commit: jest.fn(),
                rollback: jest.fn(),
            };

            jest.spyOn(PostgresManager.getInstance().sequelize, "transaction").mockResolvedValue(fakeTransaction as any);


            const result: ILocation[] = await locationService.createSelf(body);

            expect(result).toMatchObject([
                {location_id: "location1", slug: "slug1"},
                {location_id: "location2", slug: "slug2"}
            ]);

            expect(mockPublish).toHaveBeenCalledWith(
                expect.objectContaining({
                    from: process.env.FROM_MAIL,
                    to: mockCustomer.email,
                    subject: "Welcome to the platform",
                    data: expect.objectContaining({
                        action: "onboard-customer",
                        customer_id: mockCustomer.customer_id,
                        first_name: mockCustomer.first_name,
                        last_name: mockCustomer.last_name,
                        access_token: expect.any(String)
                    })
                }),
                expect.any(String),
                expect.any(String)
            );

        });

        it("should create orders when IS_FULFILLMENT_ENABLED is true", async (): Promise<void> => {
            process.env.IS_FULFILLMENT_ENABLED = "true";

            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomer);

            const mockLocation = [
                {
                    location_id: "location1",
                    slug: "slug1",
                    toJSON: jest.fn().mockReturnValue({location_id: "location1", slug: "slug1"})
                },
                {
                    location_id: "location2",
                    slug: "slug2",
                    toJSON: jest.fn().mockReturnValue({location_id: "location2", slug: "slug2"})
                }
            ] as any;

            jest.spyOn(Location, "bulkCreate").mockResolvedValue(mockLocation);
            jest.spyOn(locationService, "validateOutput").mockReturnValue(mockLocation);

            const mockPublish = jest.fn().mockResolvedValue(undefined);
            jest.spyOn(RabbitManager, 'getInstance').mockReturnValue({
                publish: mockPublish
            } as any);

            const mockItems = {
                data: [
                    {item_id: "item1", min_order_quantity: 5},
                    {item_id: "item2", min_order_quantity: 3}
                ]
            };
            jest.spyOn(ItemServiceImpl.getInstance(), "fetchAll").mockResolvedValue(mockItems as any);

            const mockPartners = {
                data: [
                    {partner_id: "partner1"}
                ]
            };
            jest.spyOn(PartnerServiceImpl.getInstance(), "fetchAll").mockResolvedValue(mockPartners as any);

            const createSpy = jest.spyOn(CustomerOrderServiceImpl.getInstance(), "create").mockResolvedValue(mockPartners as any);

            jest.spyOn(SocketManager.getInstance(), "broadcast").mockImplementation((): void => {
            });

            const fakeTransaction = {
                commit: jest.fn(),
                rollback: jest.fn(),
            };

            jest.spyOn(PostgresManager.getInstance().sequelize, "transaction").mockResolvedValue(fakeTransaction as any);

            mockCustomer.companies = [
                {
                    company_id: "company1",
                    subscription: {
                        start_date: 12312312312
                    }
                } as any
            ];

            await locationService.createSelf(body);

            expect(createSpy).toHaveBeenCalledTimes(mockLocation.length);
            expect(createSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: OrderStatus.ORDER_CREATED,
                    customer_id: mockCustomer.customer_id,
                    company_id: mockCustomer.companies[0].company_id,
                    location_id: expect.any(String),
                    partner_id: mockPartners.data[0].partner_id,
                    priority: expect.anything(),
                    items: expect.any(Array),
                }),
                expect.any(Object)
            );

            delete process.env.IS_FULFILLMENT_ENABLED;
        });

        it("should throw a ServerError if the customer does not have any companies", async (): Promise<void> => {
            const mockCustomerWithoutCompanies: ICustomer = {
                ...mockCustomer,
                companies: []
            };

            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomerWithoutCompanies);

            await expect(locationService.createSelf(body)).rejects.toThrow(ServerError);
            await expect(locationService.createSelf(body)).rejects.toThrow("Customer with email test@example.com doesn't have any companies.");
        });

        it("should throw a ServerError if no customer is found for the provided email", async (): Promise<void> => {
            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockRejectedValue(new Error("Customer not found"));

            await expect(locationService.createSelf(body)).rejects.toThrow(ServerError);
            await expect(locationService.createSelf(body)).rejects.toThrow("Failed to create location self with error:  Customer not found");
        });

        it("should throw a ServerError if location creation fails", async (): Promise<void> => {
            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomer);
            jest.spyOn(Location, "bulkCreate").mockRejectedValue(new Error("Failed to create location"));

            await expect(locationService.createSelf(body)).rejects.toThrow(ServerError);
            await expect(locationService.createSelf(body)).rejects.toThrow("Failed to create location self with error:  Failed to create location");
        });

        it("should rollback and throw ServerError if error occurs after location creation", async (): Promise<void> => {
            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomer);

            const mockLocation = [
                {
                    location_id: "location1",
                    slug: "slug1",
                    toJSON: jest.fn().mockReturnValue({location_id: "location1", slug: "slug1"})
                }
            ] as any;

            jest.spyOn(Location, "bulkCreate").mockResolvedValue(mockLocation);
            jest.spyOn(locationService, "validateOutput").mockReturnValue(mockLocation);

            jest.spyOn(locationService as any, "publishCustomerOnboardedEvent").mockResolvedValue(undefined);

            jest.spyOn(CustomerServiceImpl.getInstance(), "update").mockRejectedValue(new Error("Update failed"));

            const fakeTransaction = {
                commit: jest.fn(),
                rollback: jest.fn(),
            };
            jest.spyOn(PostgresManager.getInstance().sequelize, "transaction").mockResolvedValue(fakeTransaction as any);

            await expect(locationService.createSelf(body)).rejects.toThrow(ServerError);
            await expect(locationService.createSelf(body)).rejects.toThrow("Failed to create location self with error:  Update failed");

            expect(fakeTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe("fetchById()", (): void => {
        const body = {id: "1"};

        it("should fetch a location by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);
            Location.findOne = jest.fn().mockResolvedValue(mockLocation);

            await locationService.fetchById(body);

            expect(Location.findOne).toHaveBeenCalled();
        });

        it("should throw an error if location is not found", async (): Promise<void> => {
            Location.findOne = jest.fn().mockResolvedValue(null);

            await expect(locationService.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if an exception occurs while fetching location", async (): Promise<void> => {
            const errorMessage = "Database connection error";
            Location.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(locationService.fetchById(body)).rejects.toThrow(ServerError);
            await expect(locationService.fetchById(body)).rejects.toThrow(`Failed to get location by id with error:  ${errorMessage}`);
        });

        it("should return null if location is not found and shouldThrow is false", async (): Promise<void> => {
            Location.findOne = jest.fn().mockResolvedValue(null);

            const result: ILocation = await locationService.fetchById(body, {}, false);

            expect(result).toBeNull();
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ILocation = createdLocation;
            const cacheKey = `${CacheKeys.LOCATION}:${body.id}:options=${locationService["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(locationService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ILocation = await locationService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(locationService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should fetch all locations successfully", async (): Promise<void> => {
            const mockLocation = {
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

            const validateOutputMock = jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockLocation);

            await locationService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching locations fails", async (): Promise<void> => {
            const options = {where: {first_name: "Nonexistent"}};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(locationService, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<ILocation>);

            const result: IPaginatedResult<ILocation> = await locationService.fetchAll(params, options);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Location,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw an error if pagination fails", async (): Promise<void> => {
            const errorMessage = "Database connection error";
            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(locationService.fetchAll(params, options)).rejects.toThrow(ServerError);
            await expect(locationService.fetchAll(params, options)).rejects.toThrow(`Failed to get all locations with error:  ${errorMessage}`);
        });
    });
});
