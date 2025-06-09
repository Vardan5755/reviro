import {Constants} from '@common/io/Constants';
import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import {IDeleteBody} from '@common/io/ICustomService';
import Customer from '@config/db/models/Customer';
import Role from '@config/db/models/Role';
import {PostgresManager} from '@config/db/PostgresManager';
import {IRoleTypes} from '@config/init/auth/AuthData';
import {SocketManager} from '@config/messaging/socket/SocketManager';
import {RabbitManager} from '@config/rabbit/RabbitManager';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {AuthenticationService} from '@modules/auth-service/authorization/verify/jwt/AuthenticationService';
import {CompanyServiceImpl} from '@modules/company-service/services/company/impl/CompanyServiceImpl';
import {ICompany} from '@modules/company-service/services/io/ICompany';
import {ILocation} from '@modules/location-service/services/io/ILocation';
import {LocationServiceImpl} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {StripeServiceImpl} from '@modules/payment-service/services/stripe/impl/StripeServiceImpl';
import {StripeServiceSelfImpl} from '@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl';
import {CustomerService} from '@modules/user-service/services/customer/CustomerService';
import {CustomerServiceImpl} from '@modules/user-service/services/customer/impl/CustomerServiceImpl';
import {CustomerDataValidator} from '@modules/user-service/services/customer/validator/CustomerDataValidator';
import {IAdversusPayload, IAdversusResponse} from '@modules/user-service/services/io/IAdversus';
import {
    ICompanyOnboarding,
    ICustomer,
    ICustomerOnboarding,
    OnboardingStatuses
} from '@modules/user-service/services/io/ICustomer';
import {PaymentUtils} from '@utils/common/PaymentUtils';
import {FileUtils} from '@utils/image/FileUtils';
import {createLogger} from '@utils/logger/Log';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {PasswordUtils} from '@utils/password/PasswordUtils';
import {ValidationResult} from 'joi';
import pino from 'pino';
import {Op, Transaction} from 'sequelize';
import {PartnerServiceImpl} from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import {
    CustomerOrderServiceImpl
} from "@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl";
import {ItemServiceImpl} from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import {ICreatePaymentCompanyData} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {ReviewServiceImpl} from "@modules/review-service/services/impl/ReviewServiceImpl";
import {TemplateServiceImpl} from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import {IGenerateTemplateGroup} from "@modules/location-service/services/template/generator/io/IGenerator";
import {BadRequestError} from "@errors/BadRequestError";
import {IServiceData} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";

jest.mock("@config/db/models/Customer");
jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator", () => {
    const joi = require("joi");
    return {
        CustomerDataValidator: {
            outputSchema: joi.object({
                id: joi.string().required()
            }),
            validateOnboardCustomerRequestBody: jest.fn((): boolean => true),
            validateCreateRequestBody: jest.fn((): boolean => true),
            validateFetchByIdRequestBody: jest.fn((): boolean => true),
            validateUpdateRequestBody: jest.fn((): boolean => true),
            validateUpdateRequestParams: jest.fn((): boolean => true),
            validateDeleteRequestBody: jest.fn((): boolean => true),
            validateBuildSelfOnboardingURLRequestBody: jest.fn((): boolean => true),
            outputValidate: jest.fn((): boolean => true),
            validateGetCustomerByEmailRequestBody: jest.fn((): boolean => true),
            validateFetchCustomerByGoogleIdRequestBody: jest.fn((): boolean => true),
            validateOnboardingURLOutput: jest.fn((): boolean => true),
        }
    };
});

jest.mock("@config/rabbit/RabbitManager");
jest.mock("@modules/company-service/services/company/impl/CompanyServiceImpl", () => {
    return {
        CompanyServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                create: jest.fn(),
                createSelf: jest.fn()

            })
        }
    };
});
jest.mock("@modules/auth-service/authorization/verify/jwt/AuthenticationService", () => ({
    AuthenticationService: {
        generateJWT: jest.fn()
    }
}));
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
jest.mock("@config/db/models/Customer", () => {
    const customer = {
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        phone_number: "+37499999999",
        last_name: "Doe",
        email: "john.doe@example.com",
        gender: "Male",
        landline_number: "1234567890",
        source_of_client: "Referral",
        responsible_sales_agent: "Agent Smith",
        business_goals: ["Increase Revenue"],
        lead_id: "lead_456",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...customer
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...customer
                    })
                }
            ],
            count: 1
        })
    };
});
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

jest.mock("@config/db/models/Role", () => {
    return {
        findOne: jest.fn()

    };
});
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));
jest.mock("@utils/common/PaymentUtils", () => ({
    PaymentUtils: {
        reconstructPeriods: jest.fn().mockReturnValue([{period: "1", amount: 100}])
    }
}));
jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl", () => {
    return {
        StripeServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                getPrice: jest.fn().mockResolvedValue({
                    unit_amount: 5000,
                    currency: "USD"
                }),
                createOrUpdateCompanySubscription: jest.fn()
            })
        }
    };
});
jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl", () => {
    return {
        StripeServiceSelfImpl: {
            getInstance: jest.fn().mockReturnValue({
                createStripeCheckoutSession: jest.fn().mockResolvedValue({
                    id: "checkout_session_123",
                    url: "https://checkout.stripe.com/checkout_session_123"
                })
            })
        }
    };
});

const logger: pino.Logger = createLogger(module);

const customer = {
    first_name: "John",
    phone_number: "+37499999999",
    last_name: "Doe",
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "1234567890",
    source_of_client: "Referral",
    responsible_sales_agent: "Agent Smith",
    business_goals: ["Increase Revenue"],
    lead_id: "lead_456"
};

const createdCustomer = {
    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    phone_number: "+37499999999",
    last_name: "Doe",
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "1234567890",
    source_of_client: "Referral",
    responsible_sales_agent: "Agent Smith",
    business_goals: ["Increase Revenue"],
    lead_id: "lead_456",
    created_at: Date.now(),
    updated_at: Date.now()
} as ICustomer;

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

describe("CustomerServiceImpl", (): void => {
    let service: CustomerServiceImpl;
    let result: ICustomer;
    const body = {id: "123"};
    const mockTransaction = {
        rollback: jest.fn(),
        commit: jest.fn()
    };

    beforeEach((): void => {
        service = CustomerServiceImpl.getInstance() as CustomerServiceImpl;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: CustomerService = CustomerServiceImpl.getInstance();
            const instance2: CustomerService = CustomerServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void => {
            expect((): CustomerServiceImpl => new CustomerServiceImpl(Enforce, undefined, undefined)).toThrow(InstantiationError);
        });
    });

    it("should throw ServerError if RabbitMQ publish fails", async (): Promise<void> => {
        jest.spyOn(AuthenticationService, "generateJWT").mockReturnValue("mock_access_token");

        jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
            publish: jest.fn().mockRejectedValue(new Error("RabbitMQ error"))
        } as unknown as RabbitManager);

        const customer = {
            customer_id: "123",
            email: "test@example.com",
            first_name: "John",
            last_name: "Doe",
            password: "hashed_password"
        } as any;

        await expect(service["publishCustomerOnboardedEvent"](customer)).rejects.toThrow(ServerError);

        await expect(service["publishCustomerOnboardedEvent"](customer)).rejects.toThrow(
            "Failed to publish customer onboarded event: RabbitMQ error"
        );
    });

    it("should throw a ValidationError if output validation fails", (): void => {
        const mockCustomer = {id: "test_id", name: "Invalid Customer"};

        jest.spyOn(CustomerDataValidator, "outputValidate").mockReturnValue({
            error: new Error("Invalid customer data") as any,
            value: null
        });

        expect(() => service.validateOutput(mockCustomer, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid customer data")
        );
    });

    describe("createSubscription", (): void => {
        it("should call stripeService.createOrUpdateCompanySubscription with mapped data", async (): Promise<void> => {
            const customer = {
                customer_id: "cust-001",
                stripe_account: "acct_123",
                first_name: "John",
                last_name: "Doe",
                phone_number: "1234567890",
                email: "john@example.com",
            };

            const createPaymentCompanyData = [
                {
                    company: {
                        company_id: "comp-001",
                        stripe_customer_id: "stripe-cust-001",
                        name: "Test Company",
                        subscription: {periods: 12},
                        billing: {address: "123 St"},
                    },
                    locations: [
                        {startup_box: true},
                        {startup_box: false},
                    ],
                },
            ];

            const createOrUpdateMock = jest.fn().mockResolvedValue(undefined);
            (service as any).stripeService = {createOrUpdateCompanySubscription: createOrUpdateMock};

            await (service as any).createSubscription(customer, createPaymentCompanyData, mockTransaction);

            expect(createOrUpdateMock).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.objectContaining({
                        company_id: "comp-001",
                        customer_id: "cust-001",
                        stripe_customer_id: "stripe-cust-001",
                        stripe_account: "acct_123",
                        name: "Test Company",
                        first_name: "John",
                        last_name: "Doe",
                        phone: "1234567890",
                        email: "john@example.com",
                        subscription: {periods: 12},
                        periods: 12,
                        billing: {address: "123 St"},
                        locations: expect.arrayContaining([
                            expect.objectContaining({startup_box: true}),
                            expect.objectContaining({startup_box: false}),
                        ]),
                        locationsCount: 2,
                    }),
                ]),
                mockTransaction
            );
        });

        it("should throw ServerError if stripeService.createOrUpdateCompanySubscription fails", async (): Promise<void> => {
            const customer = {
                customer_id: "cust-001",
                stripe_account: "acct_123",
                first_name: "John",
                last_name: "Doe",
                phone_number: "1234567890",
                email: "john@example.com",
            };

            const createPaymentCompanyData = [
                {
                    company: {
                        company_id: "comp-001",
                        stripe_customer_id: "stripe-cust-001",
                        name: "Test Company",
                        subscription: {periods: 12},
                        billing: {address: "123 St"},
                    },
                    locations: [{startup_box: true}],
                },
            ];

            const errorMessage = "Stripe failure";
            (service as any).stripeService = {
                createOrUpdateCompanySubscription: jest.fn().mockRejectedValue(new Error(errorMessage))
            };

            await expect(
                (service as any).createSubscription(customer, createPaymentCompanyData, mockTransaction)
            ).rejects.toThrow(`Failed to create subscription with error: ${errorMessage}`);
        });
    });

    describe("bulkCreateLocationsWithAssociations", (): void => {
        const companyData: ICompanyOnboarding = {
            name: "Tech Solutions Inc.",
            image: "https://example.com/logo.png",
            website: "https://techsolutions.com",
            size: "medium",
            billing: {
                customer_id: "customer-123",
                billing_id: "billing-789",
                company_id: "company-456",
                street: "123 Main St",
                city: "San Francisco",
                country: "USA",
                postcode: "94105"
            },
            locations: [
                {
                    image: "https://example.com/location1.png",
                    google_id: "google-001",
                    place_id: "place-001",
                    address: "456 Market St, San Francisco, CA",
                    name: "Tech Hub SF",
                    slug: "tech-hub-sf",
                    heroboard_name: "Tech Board SF",
                    same_as_billing: true,
                    is_heroboard_active: true,
                    is_initial_fetch: false,
                    startup_box: true,
                    shipping: {
                        street: "456 Market St",
                        city: "San Francisco",
                        country: "USA",
                        postcode: "94103"
                    }
                },
                {
                    image: "https://example.com/location2.png",
                    google_id: "google-002",
                    place_id: "place-002",
                    address: "789 Broadway, New York, NY",
                    name: "Tech Hub NYC",
                    slug: "tech-hub-nyc",
                    heroboard_name: "Tech Board NYC",
                    same_as_billing: false,
                    is_heroboard_active: true,
                    is_initial_fetch: true,
                    startup_box: false,
                    shipping: {}
                }
            ],
            subscription: {
                duration: 12,
                trial_duration: 1,
                start_date: 1710000000,
                licence_fee: 99.99,
                price_id: "price-001",
                currency: "USD",
                social_contribution_fee: "10.00",
                licence_billing_cycle: "monthly"
            }
        };

        it("should create locations with correct associations and return them", async (): Promise<void> => {
            const companyId = "company-id";
            const customerId = "customer-id";

            const transformedLocations = companyData.locations.map(location => ({
                ...location,
                shipping: location.same_as_billing
                    ? companyData.billing
                    : location.startup_box === false
                        ? {
                            street: null,
                            city: null,
                            country: null,
                            postcode: null
                        }
                        : location.shipping,
                company_id: companyId,
                customer_id: customerId
            }));

            jest.spyOn(ItemServiceImpl, "getInstance").mockReturnValue({
                fetchAll: jest.fn().mockResolvedValue({
                    data: [{item_id: "item-001", min_order_quantity: 5}],
                    count: 1,
                    pages: 1,
                    page: 1
                })
            } as any);

            jest.spyOn(PartnerServiceImpl, "getInstance").mockReturnValue({
                fetchAll: jest.fn().mockResolvedValue({
                    data: [{partner_id: "partner-123"}],
                    count: 1,
                    pages: 1,
                    page: 1
                })
            } as any);

            jest.spyOn(CustomerOrderServiceImpl, "getInstance").mockReturnValue({
                create: jest.fn().mockResolvedValue({})
            } as any);

            const createdLocationsMock = transformedLocations as ILocation[];

            const createMock = jest.spyOn(LocationServiceImpl.getInstance(), "create");
            createMock.mockResolvedValue(createdLocationsMock);

            const result = await (service as any).bulkCreateLocationsWithAssociations(companyData, companyId, customerId, mockTransaction);

            expect(createMock).toHaveBeenCalled();
            expect(result).toEqual(createdLocationsMock);
        });

        it("should create locations and orders if fulfillment is enabled", async (): Promise<void> => {
            process.env.IS_FULFILLMENT_ENABLED = "true";

            const companyId = "company-id";
            const customerId = "customer-id";

            const transformedLocations = companyData.locations.map(location => ({
                ...location,
                shipping: location.same_as_billing
                    ? companyData.billing
                    : location.startup_box === false
                        ? {
                            street: null,
                            city: null,
                            country: null,
                            postcode: null
                        }
                        : location.shipping,
                company_id: companyId,
                customer_id: customerId
            }));

            const itemsMock = [
                {item_id: "item-001", min_order_quantity: 5},
                {item_id: "item-002", min_order_quantity: 2},
            ];

            const partnersMock = {
                data: [{partner_id: "partner-123"}],
                count: 1,
                pages: 1,
                page: 1
            };

            const createOrderMock = jest.fn().mockResolvedValue({});
            const createLocationMock = jest.spyOn(LocationServiceImpl.getInstance(), "create").mockResolvedValue(transformedLocations as ILocation[]);

            jest.spyOn(ItemServiceImpl, "getInstance").mockReturnValue({
                fetchAll: jest.fn().mockResolvedValue({
                    data: itemsMock,
                    count: itemsMock.length,
                    pages: 1,
                    page: 1
                })
            } as any);

            jest.spyOn(PartnerServiceImpl, "getInstance").mockReturnValue({
                fetchAll: jest.fn().mockResolvedValue(partnersMock)
            } as any);

            jest.spyOn(CustomerOrderServiceImpl, "getInstance").mockReturnValue({
                create: createOrderMock
            } as any);

            const result = await (service as any).bulkCreateLocationsWithAssociations(companyData, companyId, customerId, mockTransaction);

            expect(createLocationMock).toHaveBeenCalled();
            expect(result).toEqual(transformedLocations);

            expect(createOrderMock).toHaveBeenCalledTimes(1);
            expect(createOrderMock).toHaveBeenCalled();
        });

        it("should throw BadRequestError if no partners found", async (): Promise<void> => {
            process.env.IS_FULFILLMENT_ENABLED = "true";

            const companyId = "company-id";
            const customerId = "customer-id";

            jest.spyOn(LocationServiceImpl.getInstance(), "create").mockResolvedValue(
                companyData.locations.map(location => ({
                    ...location,
                    company_id: companyId,
                    customer_id: customerId
                })) as ILocation[]
            );

            jest.spyOn(PartnerServiceImpl.getInstance(), "fetchAll").mockResolvedValue({
                data: [],
                pages: {
                    current: 1,
                    hasNext: false,
                    hasPrev: false,
                    next: 0,
                    prev: 0,
                    total_pages: 0,
                    total_items: 0
                }
            });

            await expect(
                (service as any).bulkCreateLocationsWithAssociations(companyData, companyId, customerId, mockTransaction)
            ).rejects.toThrow(BadRequestError);

            await expect(
                (service as any).bulkCreateLocationsWithAssociations(companyData, companyId, customerId, mockTransaction)
            ).rejects.toThrow(`No partner found for company ${companyId}`);
        });
    });

    describe("create", (): void => {
        it("should throw ServerError if customer creation fails", async (): Promise<void> => {
            const body = {email: "test@example.com"};
            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: body});

            const error = new Error("DB error");
            error["errors"] = [{message: "Some database error"}];
            (Customer.create as jest.Mock).mockRejectedValue(error);

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(undefined)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            await expect(service.create(body)).rejects.toThrow(ServerError);
            await expect(service.create(body)).rejects.toThrow(
                "Failed to create customer with error:  [{\"message\":\"Some database error\"}]"
            );

            const mockTransaction = {rollback: jest.fn()};
            jest.spyOn(PostgresManager.getInstance().sequelize, "transaction").mockResolvedValue(mockTransaction as any);
            await expect(service.create(body)).rejects.toThrow(ServerError);
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it("should return the created customer on success", async (): Promise<void> => {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(createdCustomer),
                $set: jest.fn().mockResolvedValue(undefined)
            };

            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: customer});
            (Customer.create as jest.Mock).mockResolvedValue(mockCustomerInstance);

            const mockRoleInstance = {id: 1, name: IRoleTypes.Customer};
            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            result = await service.create(customer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.create).toHaveBeenCalled();
            expect(mockCustomerInstance.$set).toHaveBeenCalledWith(
                "roles",
                [{id: 1, name: "Customer"}],
                expect.objectContaining({
                    transaction: expect.any(Object)
                })
            );
        });
    });

    it("should throw ServerError if publishCustomerOnboardedEvent fails", async (): Promise<void> => {
        const mockCustomer = {id: "123"} as any;

        const spy = jest.spyOn(service as any, "publishCustomerOnboardedEvent");
        spy.mockRejectedValue(new Error("RabbitMQ is down"));

        await expect((service as any).publishEvents(mockCustomer))
            .rejects
            .toThrow("Failed to publish events: RabbitMQ is down");

        spy.mockRestore();
    });

    describe("delete", (): void => {
        it("should throw ServerError if no customer is deleted", async (): Promise<void> => {
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if deletion fails", async (): Promise<void> => {
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.destroy as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should return delete count and ID on successful deletion", async (): Promise<void> => {
            const mockUser = {
                id: "123",
                image: "image.jpg",
                destroy: jest.fn().mockResolvedValue(1)
            };

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const result: IDeleteBody = await service.delete(body);

            expect(result).toEqual({id: "123"});
            expect(mockUser.destroy).toHaveBeenCalledWith();
        });

        it("should throw ServerError if Customer.findByPk fails", async (): Promise<void> => {
            const errorMessage = "Database connection error";
            (Customer.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});

            await expect(service.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete customer with error:  ${errorMessage}`)
            );
        });

        it("should throw ServerError if customer is not found", async (): Promise<void> => {
            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});

            await expect(service.delete(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Customer with ID ${body.id} not found.`)
            );
        });
    });

    describe("createAssociationsSelf", (): void => {
        let mockTransaction: Transaction;

        const companyData = {
            name: "Test Company",
            industry: "Tech"
        } as any;

        const customerId = "12345";

        const stripeAccount = "acct_67890";

        beforeEach((): void => {
            mockTransaction = {} as Transaction;

            jest.clearAllMocks();
        });

        it("should call createSelf with correct parameters", async (): Promise<void> => {
            jest.spyOn(CompanyServiceImpl.getInstance(), "createSelf").mockResolvedValue(undefined);

            await service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction);

            expect(CompanyServiceImpl.getInstance().createSelf).toHaveBeenCalledWith(
                {
                    ...companyData,
                    customer_id: customerId,
                    stripe_account: stripeAccount
                },
                {transaction: mockTransaction}
            );
        });

        it("should throw ServerError if createSelf fails", async (): Promise<void> => {
            jest.spyOn(CompanyServiceImpl.getInstance(), "createSelf").mockRejectedValue(new Error("DB error"));

            await expect(service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction))
                .rejects.toThrow(ServerError);

            await expect(service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction))
                .rejects.toThrow("Failed to create company: DB error");
        });
    });

    describe("update", (): void => {
        const body = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            password: "newpassword123",
            image: "new-image.jpg"
        };

        const mockUser = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            image: "old-image.jpg",
            update: jest.fn().mockResolvedValue([1]),
            toJSON: jest.fn().mockReturnValue({
                id: body.id,
                name: body.name,
                image: "old-image.jpg"
            }),
            $set: jest.fn()
        };

        const hashedPassword = "hashedpassword123";

        it("should throw ServerError if customer is not found", async (): Promise<void> => {
            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.update(body)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, `Customer with ID ${body.id} not found.`));
        });

        it("should throw ServerError if update fails after finding user", async (): Promise<void> => {
            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            const mockUser = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                image: "old-image.jpg",
                update: jest.fn().mockRejectedValue(new Error("DB error")),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            };
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to update customer with error:  DB error")
            );
        });

        it("should throw ServerError if password generation fails", async (): Promise<void> => {
            const errorMessage = "Password hashing failed";

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${errorMessage}`)
            );

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);
        });

        it("should update password correctly when password is provided", async (): Promise<void> => {
            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(service, "validateOutput").mockReturnValue({
                ...createdCustomer,
                password: hashedPassword
            });

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockResolvedValue({
                password: body.password,
                hashedPassword: hashedPassword
            });


            const updatedUser: ICustomer = await service.update(body);

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);

            expect(updatedUser.password).toBe(hashedPassword);

            expect(mockUser.update).toHaveBeenCalled();
        });

        it("should set roles for customer if is_role_needed is true", async (): Promise<void> => {
            const body = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John Doe",
                is_role_needed: true
            };

            const mockRole = {name: IRoleTypes.Customer};

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);
            (Role.findOne as jest.Mock).mockResolvedValue(mockRole);

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            jest.spyOn(service, "validateOutput").mockReturnValue({
                ...createdCustomer,
                password: hashedPassword
            });

            await service.update(body);

            expect(Role.findOne).toHaveBeenCalledWith({
                where: {name: IRoleTypes.Customer},
                transaction: mockTransaction
            });

            expect(mockUser.$set).toHaveBeenCalledWith("roles", [mockRole], {transaction: mockTransaction});
        });

        it("should throw ServerError if an error occurs while fetching customer", async (): Promise<void> => {
            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            const error = new Error("Database connection error");
            (Customer.findByPk as jest.Mock).mockRejectedValue(error);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update customer with error:  ${error.message}`)
            );
        });

        it("should successfully update the customer and return updated data", async (): Promise<void> => {
            jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue();
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            await service.update(body);

            expect(mockUser.update).toHaveBeenCalledWith(
                {
                    name: body.name,
                    password: "hashedpassword123",
                    image: "new-image.jpg"
                },
                {transaction: mockTransaction}
            );
            expect(mockUser.toJSON).toHaveBeenCalled();
            expect(FileUtils.deleteImage).toHaveBeenCalled();
        });
    });

    describe("createAssociations", (): void => {
        const companyData: ICompanyOnboarding = {
            name: "Test Company",
            image: "image-url",
            website: "https://test.com",
            size: "medium",
            billing: {
                customer_id: "customer-id",
                billing_id: "",
                company_id: "",
                street: "",
                city: "",
                country: "",
                postcode: ""
            },
            locations: [
                {
                    image: "test",
                    google_id: "test",
                    place_id: "test",
                    address: "test",
                    name: "test",
                    slug: "test",
                    heroboard_name: "test",
                    same_as_billing: true,
                    is_heroboard_active: true,
                    is_initial_fetch: true,
                    shipping: {}
                }
            ],
            subscription: {
                duration: 0,
                trial_duration: 0,
                start_date: 0,
                licence_fee: 0,
                price_id: "",
                currency: "",
                social_contribution_fee: "",
                licence_billing_cycle: ""
            }
        };
        const customerId = "customer-id";
        const stripeAccount = "source";
        const transaction: Transaction = {} as Transaction;

        it("should throw ServerError if creating locations fails", async (): Promise<void> => {
            const bulkCreateMock = jest.spyOn(service as any, "bulkCreateLocationsWithAssociations");
            bulkCreateMock.mockRejectedValue(new Error("Bulk create error"));

            await expect(service["createAssociations"](companyData, customerId, stripeAccount, transaction, serviceData))
                .rejects.toThrow(
                    new ServerError(ServerError.INTERNAL, "Cannot read properties of undefined (reading 'company_id')")
                );
        });

        it("should return the created company and locations with subscription periods assigned", async (): Promise<void> => {
            const companyMock = {
                company_id: "company-id",
                subscription: {}
            } as ICompany;

            const locationsMock = [{}] as ILocation[];

            jest.spyOn(CompanyServiceImpl.getInstance(), "create").mockResolvedValue(companyMock);
            jest.spyOn(service as any, "bulkCreateLocationsWithAssociations").mockResolvedValue(locationsMock);

            const result = await (service as any).createAssociations(companyData, customerId, stripeAccount, transaction);

            expect(result.company).toEqual(companyMock);
            expect(result.locations).toEqual(locationsMock);
            expect(result.company.subscription.periods).toEqual(companyData.subscription.periods);
        });

        it("should throw ServerError if creating the company fails", async (): Promise<void> => {
            const createMock = CompanyServiceImpl.getInstance().create as jest.Mock;
            createMock.mockRejectedValue(new Error("Database error"));

            await expect((service as any).createAssociations(companyData, customerId, stripeAccount, transaction))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to create company: Database error"));
        });
    });

    describe("selfOnboard", (): void => {
        const customerOnboarding: ICustomerOnboarding = {
            customer: {
                customer_id: "asda",
                email: "test@example.com",
                first_name: "John",
                last_name: "Doe",
                phone_number: "+1234567890",
                image: "",
                gender: "Male",
                landline_number: "9876543210",
                source_of_client: "Referral",
                stripe_account: "stripe_abc123",
                responsible_sales_agent: "Agent Smith",
                business_goals: ["Increase Revenue"],
                lead_id: "lead_123"
            },
            companies: [
                {
                    company_id: "company123",
                    name: "Test Company",
                    image: "asdas",
                    website: "asdas",
                    nature_of_business: "reviro",
                    size: "big"
                }
            ]
        } as any;

        const mockCreatedCustomer = {
            customer_id: "customer123",
            ...customerOnboarding.customer,
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it("should rollback the transaction if an error occurs during customer creation", async (): Promise<void> => {
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockRejectedValue(new Error("DB error"));

            await expect(service.selfOnboard(customerOnboarding)).rejects.toThrow(ServerError);
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it("should commit the transaction on success", async (): Promise<void> => {
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockResolvedValue(mockCreatedCustomer);
            CustomerServiceImpl.prototype["createAssociationsSelf"] = jest.fn().mockResolvedValue(undefined);
            CustomerServiceImpl.prototype["publishCustomerOnboardedEvent"] = jest.fn().mockResolvedValue(undefined);

            jest.spyOn(SocketManager.getInstance(), "broadcast").mockImplementation((): void => {
            });

            await service.selfOnboard(customerOnboarding);

            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(SocketManager.getInstance().broadcast).toHaveBeenCalled();
        });

        it("should rollback the transaction if an error occurs during associations or event publishing", async (): Promise<void> => {
            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockResolvedValue(mockCreatedCustomer);
            CustomerServiceImpl.prototype["createAssociationsSelf"] = jest.fn().mockRejectedValue(new Error("Associations error"));

            await expect(service.selfOnboard(customerOnboarding)).rejects.toThrow("Associations error");
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe("onboard", (): void => {
        const customer = {
            customer_id: "some-id",
            email: "customer@example.com",
            customer_short_id: "1",
            customer_call_date: 123,
            first_name: "John",
            last_name: "Doe",
            title: "John Doe",
            gender: "Male",
            stripe_account: "reviro",
            landline_number: "123-456-7890",
            source_of_client: "Referral",
            responsible_sales_agent: "Agent Name",
            business_goals: ["Increase sales"],
            lead_id: "lead-id"
        };

        const body = {
            customer: {
                ...customer
            },
            companies: []
        };

        it("should throw ServerError if onboarding fails", async (): Promise<void> => {
            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: body});
            jest.spyOn(service, "create").mockRejectedValue(new Error("Create failed"));

            await expect(service.onboard(body, {}, serviceData)).rejects.toThrow(ServerError);
        });

        it("should publish an event after successful onboarding", async (): Promise<void> => {
            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service, "create").mockResolvedValue(createdCustomer);

            jest.spyOn(service as any, "createSubscription").mockResolvedValue({
                id: "sub_test_123",
            });

            (RabbitManager.getInstance as jest.Mock).mockReturnValue({
                publish: jest.fn(),
            });

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn(),
                    }),
                },
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            result = await service.onboard(body, {}, serviceData);

            expect(result).toEqual(createdCustomer);
        });

        it("should log an error if initiateFetchReviewsJob fails", async (): Promise<void> => {
            const mockCompany = {
                company_name: "Test Corp",
                company_id: "company_id",
                location: "Test Location"
            } as unknown as ICompanyOnboarding;

            const bodyWithCompany = {
                customer: {...customer},
                companies: [mockCompany]
            };

            const mockCreatePaymentCompanyData: ICreatePaymentCompanyData = {
                locations: [{location_id: "loc_123"}] as ILocation[]
            } as ICreatePaymentCompanyData;

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: bodyWithCompany});

            jest.spyOn(service, "create").mockResolvedValue(createdCustomer);

            jest.spyOn(service as any, "createSubscription").mockResolvedValue(true);
            jest.spyOn(service as any, "createAssociations").mockResolvedValue(mockCreatePaymentCompanyData);
            jest.spyOn(TemplateServiceImpl.getInstance(), "fetchByLocationId").mockResolvedValue({} as IGenerateTemplateGroup)
            jest.spyOn(service as any, "publishEvents").mockResolvedValue(false);

            (RabbitManager.getInstance as jest.Mock).mockReturnValue({
                publish: jest.fn()
            });

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            const result: ICustomer = await service.onboard(bodyWithCompany, {}, serviceData);

            expect(result).toEqual(createdCustomer);
        });

        it("should call createAssociations for each company and publish events", async (): Promise<void> => {
            const mockCompany = {
                company_id: "company_id",
                company_name: "Test Corp",
                location: "Test Location"
            } as unknown as ICompanyOnboarding;

            const bodyWithCompany = {
                customer: {...customer},
                companies: [mockCompany]
            };

            const mockCreatePaymentCompanyData: ICreatePaymentCompanyData = {
                locations: [{location_id: "loc_123"}] as ILocation[]
            } as ICreatePaymentCompanyData;

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: bodyWithCompany});

            jest.spyOn(service, "create").mockResolvedValue(createdCustomer);

            jest.spyOn(service as any, "createAssociations").mockResolvedValue(mockCreatePaymentCompanyData);

            jest.spyOn(service as any, "publishEvents").mockResolvedValue(true);

            (RabbitManager.getInstance as jest.Mock).mockReturnValue({
                publish: jest.fn()
            });

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(ReviewServiceImpl, "getInstance").mockReturnValue({
                initiateFetchReviewsJob: jest.fn().mockResolvedValue(undefined)
            } as unknown as ReviewServiceImpl);

            const result: ICustomer = await service.onboard(bodyWithCompany, {}, serviceData);

            expect(result).toEqual(createdCustomer);
            expect(service["createAssociations"]).toHaveBeenCalledWith(mockCompany, createdCustomer.customer_id, createdCustomer.stripe_account, expect.anything(), serviceData);
            expect(service["publishEvents"]).toHaveBeenCalled();
        });


        it("should throw ServerError if customer creation fails and transaction rollback is triggered", async (): Promise<void> => {
            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service, "create").mockRejectedValue(new Error("Customer creation failed"));

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            await expect(service.onboard(body, {}, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to onboard customer: Customer creation failed")
            );

            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it("should throw ServerError if company creation fails and transaction rollback is triggered", async (): Promise<void> => {
            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service, "create").mockResolvedValue(createdCustomer);

            jest.spyOn(service as any, "createAssociations").mockRejectedValue(new Error("Failed to create company"));

            jest.spyOn(service as any, "publishEvents").mockRejectedValue(new Error("Failed to create company"));

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            await expect(service.onboard(body, {}, serviceData)).rejects.toThrow(new Error("Failed to create company"));

            expect(logger.error).toHaveBeenCalledWith("Failed to create company or its associations: Failed to create company");

            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe("buildSelfOnboardingURL", (): void => {
        it("should throw a ValidationError if validation fails", async (): Promise<void> => {
            const mockBody: Partial<IAdversusPayload> = {
                price_id: "test_price_id"
            } as IAdversusPayload;

            PaymentUtils.reconstructPeriods = jest.fn().mockReturnValue([{period: "1", amount: 100}]);
            const validationError = new Error("Validation failed");
            (CustomerDataValidator.validateOnboardingURLOutput as jest.Mock).mockReturnValue({
                error: validationError,
                value: null
            });

            await expect(service.buildSelfOnboardingURL(mockBody)).rejects.toThrow(ValidationError);
            expect(logger.error).toHaveBeenCalledWith(
                `Failed to generate self-onboarding URL with error: ${validationError.message}`
            );
        });

        it("should return a valid self-onboarding URL if everything is correct", async (): Promise<void> => {
            const mockBody: Partial<IAdversusPayload> = {
                price_id: "test_price_id",
                stripe_account: "test_account",
                first_name: "John",
                last_name: "Doe",
                phone_number: "123456789",
                email: "john@example.com",
                start_date: "2025-03-10",
                duration: 12,
                licence_fee: 1000,
                social_contribution_fee: 50,
                licence_billing_cycle: "monthly",
                currency: "USD"
            } as unknown as IAdversusPayload;

            PaymentUtils.reconstructPeriods = jest.fn().mockReturnValue([{period: "1", amount: 100}]);

            StripeServiceImpl.getInstance().getPrice = jest.fn().mockResolvedValue({
                unit_amount: 2000
            });

            StripeServiceSelfImpl.getInstance().createStripeCheckoutSession = jest.fn().mockResolvedValue({
                client_secret: "test_secret"
            });

            CustomerDataValidator.validateOnboardingURLOutput = jest.fn().mockReturnValue({
                error: null,
                value: {self_onboarding_url: "https://example.com/onboarding?param=test"}
            });

            const result: IAdversusResponse = await service.buildSelfOnboardingURL(mockBody);

            expect(result).toEqual({self_onboarding_url: "https://example.com/onboarding?param=test"});
        });

        it("should throw a ServerError if an unexpected error occurs", async (): Promise<void> => {
            const mockBody: Partial<IAdversusPayload> = {
                price_id: "test_price_id"
            } as IAdversusPayload;

            PaymentUtils.reconstructPeriods = jest.fn().mockReturnValue([{period: "1", amount: 100}]);
            (CustomerDataValidator.validateOnboardingURLOutput as jest.Mock).mockReturnValue({
                error: null,
                value: {self_onboarding_url: "test_url"}
            });

            const errorMessage = "Stripe API failed";
            StripeServiceImpl.getInstance().getPrice = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(service.buildSelfOnboardingURL(mockBody)).rejects.toThrowError(
                new ServerError(ServerError.INTERNAL, `Failed to generate self-onboarding URL with error: ${errorMessage}`)
            );
        });
    });

    describe("fetchByID", (): void => {
        it("should return the customer on successful fetch", async (): Promise<void> => {
            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            result = await service.fetchById(body);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.findByPk).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ServerError if customer with the given ID does not exist", async (): Promise<void> => {
            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Customer with id: ${body.id} does not exist`)
            );
        });

        it("should throw ServerError if fetching customer by ID fails", async (): Promise<void> => {
            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const error = new Error("Database error");
            (Customer.findByPk as jest.Mock).mockRejectedValue(error);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get customer by id: ${error.message}`)
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ICustomer = createdCustomer;

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ICustomer = await service.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalled();

            jest.resetAllMocks();
        });
    });

    describe("fetchByEmail", (): void => {
        const body = {email: "invalid-email"};

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({
                error: {message: "Validation failed"}
            } as ValidationResult);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError if fetching by email fails", async (): Promise<void> => {
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the customer on successful fetch", async (): Promise<void> => {
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            await service.fetchByEmail(body);

            expect(Customer.findOne).toHaveBeenCalled();
        });

        it("should return null if customer is not found and shouldThrow is false", async (): Promise<void> => {
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByEmail(body, false);

            expect(result).toBeNull();
            expect(Customer.findOne).toHaveBeenCalledWith({where: {email: body.email}});
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ICustomer = createdCustomer;

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ICustomer = await service.fetchByEmail(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalled();

            jest.resetAllMocks();
        });

        describe("fetchByGoogleId", (): void => {
            const body = {google_id: "invalid-google-id"};

            it("should throw ValidationError if validation fails", async (): Promise<void> => {
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                    error: {message: "Validation failed"}
                } as ValidationResult);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);
            });

            it("should throw ServerError if fetching by Google ID fails", async (): Promise<void> => {
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
                (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });

            it("should return the customer on successful fetch", async (): Promise<void> => {
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

                (Customer.findOne as jest.Mock).mockResolvedValue({
                    toJSON: jest.fn().mockReturnValue(createdCustomer)
                });

                await service.fetchByGoogleId(body);

                expect(Customer.findOne).toHaveBeenCalled();
            });

            it("should return null if customer is not found and shouldThrow is false", async (): Promise<void> => {
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

                (Customer.findOne as jest.Mock).mockResolvedValue(null);

                result = await service.fetchByGoogleId(body, false);

                expect(result).toBeNull();

                expect(Customer.findOne).toHaveBeenCalledWith({where: {google_id: body.google_id}});
            });

            it("should throw ServerError if no customer is found", async (): Promise<void> => {
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
                (Customer.findOne as jest.Mock).mockResolvedValue(null);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });

            it("should return the cached user if found in cache", async (): Promise<void> => {
                const cachedUser: ICustomer = createdCustomer;

                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
                jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

                const result: ICustomer = await service.fetchByGoogleId(body);

                expect(result).toEqual(cachedUser);
                expect(service["cacheUtils"].get).toHaveBeenCalled();

                jest.resetAllMocks();
            });
        });

        it("should throw ServerError if no customer is found", async (): Promise<void> => {
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });
    });

    describe("resendOnboardingEmail", (): void => {
        it("should successfully resend the onboarding email", async (): Promise<void> => {
            jest.spyOn(service, "fetchById").mockResolvedValue(createdCustomer);

            (AuthenticationService.generateJWT as jest.Mock).mockReturnValue("mock_access_token");

            const mockPublish = jest.fn().mockResolvedValue(undefined);
            jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
                publish: mockPublish,
            } as unknown as RabbitManager);

            result = await service.resendOnboardingEmail({id: "123"});

            expect(service.fetchById).toHaveBeenCalledWith({id: "123"}, {});

            expect(AuthenticationService.generateJWT).toHaveBeenCalledWith(
                {login_type: "CUSTOMER_LOGIN"},
                {subject: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", expiresIn: Constants.DEFAULT_JWT_EXPIRATION}
            );
            expect(result).toEqual(createdCustomer);
        });

        it("should throw ServerError when fetchById fails", async (): Promise<void> => {
            jest.spyOn(service, "fetchById").mockRejectedValue(new Error("Database error"));

            await expect(service.resendOnboardingEmail({id: "123"})).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Database error")
            );

            expect(service.fetchById).toHaveBeenCalledWith({id: "123"}, {});
        });
    });

    describe("fetchAll", (): void => {
        const params = {page: 1, size: 10};
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should return paginated customer data on successful fetch", async (): Promise<void> => {
            const mockCustomers = {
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

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockCustomers);

            await service.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });


        it("should modify filters for onboarding_status PENDING correctly", async (): Promise<void> => {
            const paramsWithPending = {onboarding_status: "PENDING"};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {onboarding_status: "PENDING"}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<ICustomer>);

            const result: IPaginatedResult<ICustomer> = await service.fetchAll(paramsWithPending, options);

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Customer,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({
                    where: {
                        onboarding_status: {
                            [Op.notIn]: [
                                OnboardingStatuses.SUCCESS,
                                OnboardingStatuses.PAYMENT_CREATED,
                                OnboardingStatuses.PAYMENT_METHOD_ATTACHED
                            ]
                        }
                    }
                })
            );

            expect(validateOutputMock).toHaveBeenCalled();
            expect(result).toEqual(pages);
        });


        it("should return empty result if no customers match the filters", async (): Promise<void> => {
            const options = {where: {first_name: "Nonexistent"}};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {first_name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<ICustomer>);

            const result: IPaginatedResult<ICustomer> = await service.fetchAll(params, options);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Customer,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw ServerError if fetching customers fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(service.fetchAll(params, options)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to get all customers with error: Database error")
            );
        });
    });

    describe("fetchCurrentStateByEmail", (): void => {
        let result: Partial<ICustomer>;

        it("should return customer state when email exists", async (): Promise<void> => {
            const mockCustomer = {
                customer_id: "123",
                onboarding_status: "pending",
                toJSON: jest.fn().mockReturnValue({customer_id: "123", onboarding_status: "pending"})
            };

            (Customer.findOne as jest.Mock).mockResolvedValue(mockCustomer);
            jest.spyOn(service, "validateOutput").mockReturnValue(mockCustomer.toJSON());

            result = await service.fetchCurrentStateByEmail({email: "test@example.com"});

            expect(Customer.findOne).toHaveBeenCalledWith({
                where: {email: "test@example.com"}
            });
            expect(service.validateOutput).toHaveBeenCalledWith(
                expect.objectContaining({
                    access_token: "Bearer mock_access_token",
                    customer_id: "123",
                    onboarding_status: "pending"
                }),
                ValidationTypes.SINGLE_ATTRIBUTES
            );

            expect(result).toEqual({customer_id: "123", onboarding_status: "pending"});
        });

        it("should return null when customer does not exist and shouldThrow is false", async (): Promise<void> => {
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchCurrentStateByEmail({email: "test@example.com"});

            expect(Customer.findOne).toHaveBeenCalledWith({
                where: {email: "test@example.com"}
            });
            expect(result).toBeNull();
        });

        it("should throw ServerError when customer does not exist and shouldThrow is true", async (): Promise<void> => {
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(
                service.fetchCurrentStateByEmail({email: "test@example.com"}, true)
            ).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, "State: Customer with email: test@example.com does not exist"));
        });

        it("should throw ServerError when database query fails", async (): Promise<void> => {
            (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB query failed"));

            await expect(service.fetchCurrentStateByEmail({email: "test@example.com"})).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to get customer current state by email: test@example.com: DB query failed")
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const body = {email: "test@example.com"};
            const cachedUser: ICustomer = createdCustomer;

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: Partial<ICustomer> = await service.fetchCurrentStateByEmail(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalled();

            jest.resetAllMocks();
        });
    });
});

function Enforce(): void {
}
