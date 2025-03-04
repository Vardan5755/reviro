import Customer from "@config/db/models/Customer";
import Role from "@config/db/models/Role";
import { PostgresManager } from "@config/db/PostgresManager";
import { IRoleTypes } from "@config/init/auth/AuthData";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerController
} from "@modules/user-service/controllers/customer/CustomerController";
import {
    CustomerControllerImpl
} from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import {
    CustomerService
} from "@modules/user-service/services/customer/CustomerService";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { CustomRequest } from "@utils/http/CustomRequest";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { Request, Response } from "express";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import {
    TemplateServiceImpl
} from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { ServerError } from "@errors/ServerError";
import { IAdversusResponse } from "@modules/user-service/services/io/IAdversus";
import { FilterUtils } from "@utils/filters/FilterUtils";
import {
    StripeServiceImpl
} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import { PaymentUtils } from "@utils/common/PaymentUtils";
import { AxiosManager } from "@config/axios/AxiosManager";

const mockCustomer: ICustomer = {
    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    phone_number: "+37499999999",
    last_name: "Doe",
    title:"John Doe",
    customer_call_date:123,
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "1234567890",
    stripe_account:"reviro",
    source_of_client: "reviro",
    responsible_sales_agent: "Agent Smith",
    business_goals: ["Increase Revenue"],
    lead_id: "lead_456",
    created_at: Date.now(),
    updated_at: Date.now()
};

jest.mock("@config/db/PostgresManager");

jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl", () =>
{
    return {
        StripeServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                getPrice: jest.fn().mockResolvedValue({
                    unit_amount: 5000,
                    currency: "USD"
                })
            })
        }
    };
});

jest.mock("@modules/location-service/services/location/impl/LocationServiceImpl", () =>
{
    return {
        LocationServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                update: jest.fn().mockResolvedValue(true),
                create: jest.fn().mockResolvedValue({
                    id: "mock-location-id",
                    locations: [],
                    customer_id: "mock-customer-id",
                    company_id: "mock-company-id"
                })
            })
        }
    };
});

jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl", () =>
{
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

jest.mock("@utils/common/PaymentUtils", () => ({
    PaymentUtils: {
        reconstructPeriods: jest.fn().mockReturnValue([{ period: "1", amount: 100 }])
    }
}));

jest.mock("@utils/image/ImageUtils", () => ({
    ImageUtils: {
        saveBase64Image: jest.fn(),
        saveEntityImages: jest.fn(),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@config/db/models/Customer", () =>
{
    const customer = {
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        phone_number: "+37499999999",
        last_name: "Doe",
        title:"John Doe",
        customer_call_date:123,
        email: "john.doe@example.com",
        gender: "Male",
        landline_number: "1234567890",
        stripe_account:"reviro",
        source_of_client: "reviro",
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
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            }),
            update: jest.fn().mockResolvedValue({
                ...customer
            }),
            destroy: jest.fn().mockResolvedValue({
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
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

jest.mock("@config/db/models/Company", () =>
{
    const company = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        website: "https://businesssolutions.com",
        subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
        heroboard_name:"Test",
        stripe_account:"reviro",
        nature_of_business: "Business",
        size: "size2",
        image: "bbb",
        name: "Example Company",
        address: "123 Main St, City, Country",
        created_at: 1733555396353,
        updated_at: 1733555396353,
        subscription: {
            periods: ["asdasdasd"],
            subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            duration:12312312,
            start_date:Date.now(),
            licence_fee:123,
            currency:"usd",
            price_id:"123",
            licence_billing_cycle:"monthly",
            created_at: Date.now(),
            updated_at: Date.now()
        }
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...company,
            dataValues: {
                ...company
            },
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        })
    };
});

jest.mock("@config/db/models/Location", () =>
{
    const location = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "Example Company",
        heroboard_name:"Test",
        is_initial_fetch: true,
        place_id: "place_123",
        slug: "456-business-ave-new-york",
        shipping: {
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
            shipping_id: "420efe7c-5fb3-4b62-a955-7d3f96b983cd",
            street: "123 Main St",
            city: "Yerevan",
            country: "Armenia",
            postcode: "0001",
            created_at: 1733555396353,
            updated_at: 1733555396353
        },
        location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
        subscription: {
            subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
            status: "active",
            duration: 6,
            plan: "premium",
            start_date: 1733490976943,
            billing_start_date: 1736082976943,
            licence_fee: "59.9",
            currency: "eur",
            end_date: "2025-01-01",
            price_id: "price_1PslAwEnVgHngFo4boijaEfN",
            licence_billing_cycle: "monthly",
            created_at: 1733555396353,
            updated_at: 1733555396353,
            periods: ["asdasdasd"]
        },
        address: "456 Secondary St",
        city: "Yerevan",
        country: "Armenia",
        created_at: 1733555396353,
        updated_at: 1733555396353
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
        bulkCreate: jest.fn().mockResolvedValue([
            {
                ...location,
                toJSON: jest.fn().mockReturnValue({
                    ...location
                })
            }
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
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
        ])
    };
});

jest.mock("@config/db/models/ReviewTask", () =>
{
    const reviewTask = {
        review_task_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        company_id: "Example Company",
        status:"completed",
        is_initial_fetch: true,
        external_task_id: "place_123",
        results_location: "456-business-ave-new-york",
        created_at: 1733555396353,
        updated_at: 1733555396353
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...reviewTask,
            dataValues: {
                ...reviewTask
            },
            toJSON: jest.fn().mockReturnValue({
                ...reviewTask
            })
        })
    };
});

jest.mock("@config/db/models/Subscription", () =>
{
    const subscription = {
        subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
        status: "active",
        duration: 6,
        plan: "premium",
        start_date: 1733490976943,
        billing_start_date: 1736082976943,
        licence_fee: "59.9",
        currency: "eur",
        end_date: "2025-01-01",
        price_id: "price_1PslAwEnVgHngFo4boijaEfN",
        licence_billing_cycle: "monthly",
        created_at: 1733555396353,
        updated_at: 1733555396353
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...subscription,
            dataValues: {
                ...subscription
            },
            toJSON: jest.fn().mockReturnValue({
                ...subscription
            })
        })
    };
});

jest.mock("@config/db/models/Shipping", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            shipping_id: "420efe7c-5fb3-4b62-a955-7d3f96b983cd",
            location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            street: "123 Main St",
            city: "Yerevan",
            country: "Armenia",
            postcode: "0001",
            created_at: 1733555396353,
            updated_at: 1733555396353,
            dataValues: {
                shipping_id: "ae196fcc-dddb-455c-94e4-266b60bacdb1",
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                street: "123 Main St",
                city: "Yerevan",
                country: "Armenia",
                postcode: "0001",
                created_at: 1733555396353,
                updated_at: 1733555396353
            }
        })
    };
});

jest.mock("@config/db/models/Role", () =>
{
    return {
        findOne: jest.fn()

    };
});

jest.mock("@utils/response/ServiceResponse", () =>
{
    return {
        ServiceResponse: jest.fn().mockImplementation(function (): void
        {
            this.setOutcome = jest.fn().mockReturnThis();
            this.setStatus = jest.fn().mockReturnThis();
            this.send = jest.fn().mockReturnThis();
        })
    };
});

jest.mock("@config/axios/AxiosManager", () =>
{
    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn()
                }
            })
        }
    };
});

describe("CustomerControllerImpl", (): void =>
{
    let serviceMock: jest.Mocked<CustomerService>;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let controller: CustomerControllerImpl;
    const next = jest.fn();

    beforeEach((): void =>
    {
        serviceMock = {
            create: jest.fn(),
            onboard: jest.fn(),
            delete: jest.fn(),
            update: jest.fn(),
            fetchById: jest.fn(),
            fetchAll: jest.fn(),
            selfOnboard:jest.fn(),
            resendOnboardingEmail:jest.fn(),
            fetchCurrentStateByEmail:jest.fn(),
            buildSelfOnboardingURL:jest.fn()
        } as unknown as jest.Mocked<CustomerService>;

        req = {
            body: {},
            params: {},
            query: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            send: jest.fn(),
            json: jest.fn()
        };

        controller = CustomerControllerImpl.getInstance() as CustomerControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should throw InstantiationError if instantiated directly without enforce", (): void =>
        {
            expect((): CustomerControllerImpl => new CustomerControllerImpl(serviceMock, undefined as any)).toThrow(InstantiationError);
        });

        it("should return a singleton instance", (): void =>
        {
            const instance1: CustomerController = CustomerControllerImpl.getInstance();
            const instance2: CustomerController = CustomerControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("handleSuccessResponse", (): void =>
    {
        const status = 200;

        it("should handle success response without pagination", (): void =>
        {
            const outcome = { message: "Success" };

            controller.handleSuccessResponse(res as Response, outcome, false, status);

            const mockServiceResponse: any = (ServiceResponse as jest.Mock).mock.instances[0];

            expect(ServiceResponse).toHaveBeenCalledWith(res);

            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(outcome);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(status);

            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle success response with pagination", (): void =>
        {
            const outcome = { data: [{ id: 1, name: "John Doe" }], pages: 5 };
            const pagination = true;

            controller.handleSuccessResponse(res as Response, outcome, pagination, status);

            const mockServiceResponse: any = (ServiceResponse as jest.Mock).mock.instances[0];

            expect(ServiceResponse).toHaveBeenCalledWith(res);

            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ "message": "Success" });
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(status);

            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });

    describe("createHandler", (): void =>
    {
        it("should handle successful customer creation", async (): Promise<void> =>
        {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(mockCustomer),
                $set: jest.fn().mockResolvedValue(undefined)
            };

            serviceMock.create.mockResolvedValue(mockCustomer);

            req.body = mockCustomer;

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201).send(mockCustomer);
                });

            const mockRoleInstance = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: IRoleTypes.Customer
            };

            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            jest.spyOn(Customer, "create").mockResolvedValue(mockCustomerInstance as any);

            await controller.createHandler(req as Request, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalledWith(mockCustomer);
            expect(mockCustomerInstance.$set).toHaveBeenCalledWith(
                "roles",
                [{ id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "Customer" }],
                expect.objectContaining({
                    transaction: expect.any(Object)
                })
            );
        });
    });

    describe("selfOnboardHandler", (): void =>
    {
        it("should handle successful self onboarding", async (): Promise<void> =>
        {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(mockCustomer),
                $set: jest.fn().mockResolvedValue(undefined),
                setDataValue: jest.fn(),
                get: jest.fn().mockReturnValue(mockCustomer)
            };

            serviceMock.selfOnboard.mockResolvedValue(mockCustomer);

            req.body = {
                customer: {},
                companies: []
            };

            const mockSocketInstance = {
                broadcast: jest.fn()
            };

            jest.spyOn(Customer, "create").mockResolvedValue(mockCustomerInstance as any);

            const mockRoleInstance = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: IRoleTypes.Customer
            };
            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
                publish: jest.fn()
            } as unknown as RabbitManager);

            jest.spyOn(SocketManager, "getInstance").mockReturnValue(mockSocketInstance as unknown as SocketManager);

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201).send(mockCustomer);
                });

            await controller.selfOnboardHandler(req as CustomRequest, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalledWith(mockCustomer);
        });
    });

    describe("onboardHandler", (): void =>
    {
        it("should handle successful customer onboarding", async (): Promise<void> =>
        {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(mockCustomer),
                $set: jest.fn().mockResolvedValue(undefined),
                setDataValue: jest.fn(),
                get: jest.fn().mockReturnValue(mockCustomer)
            };

            const mockResponse = {
                status: 202,
                statusText: "ACCEPTED",
                data: {
                    status: "completed",
                    message: "Success",
                    id:"123",
                    results_location:"asdadasdas",
                    reviews: []
                }
            };

            jest.spyOn(Customer, "create").mockResolvedValue(mockCustomerInstance as any);

            const mockCustomerWithCompanies = {
                customer: mockCustomer,
                companies: [
                    {
                        name: "John Doe Ltd",
                        image: null,
                        website: "https://johndoe.com",
                        nature_of_business: "Software Development",
                        heroboard_name:"Test",
                        source_of_client:"reviro",
                        size: "Medium",
                        billing: {
                            street: "123 Main St",
                            city: "Yerevan",
                            country: "Armenia",
                            postcode: "0001",
                            vat_number: ""
                        },
                        locations: [
                            {
                                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                                subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                                place_id: "place_123",
                                slug: "456-business-ave-new-york",
                                heroboard_name:"Test",
                                is_initial_fetch: true,
                                shipping: {
                                    shipping_id: "420efe7c-5fb3-4b62-a955-7d3f96b983cd",
                                    street: "123 Main St",
                                    city: "Yerevan",
                                    country: "Armenia",
                                    postcode: "0001"
                                },
                                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                                name: "Main Office",
                                address: "456 Secondary St",
                                city: "Yerevan",
                                country: "Armenia",
                                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"
                            }
                        ],
                        subscription: {
                            subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                            location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                            periods: ["asdasd"],
                            status: "active",
                            duration: 6,
                            plan: "premium",
                            start_date: 1733490976943,
                            billing_start_date: 1736082976943,
                            licence_fee: "59.9",
                            currency: "eur",
                            end_date: "2025-01-01",
                            price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                            licence_billing_cycle: "monthly"
                        }
                    }
                ]
            };

            serviceMock.onboard.mockResolvedValue(mockCustomerWithCompanies.customer);

            jest.spyOn(TemplateServiceImpl.getInstance(), "fetchByLocationId").mockResolvedValue({
                web:[
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ],
                physical:[
                    {
                        name: "asda",
                        material_type: "",
                        formats: []
                    }
                ]
            });

            const mockRoleInstance = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: IRoleTypes.Customer
            };
            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
                publish: jest.fn()
            } as unknown as RabbitManager);

            (AxiosManager.getInstance().axiosClient.get as jest.Mock).mockResolvedValue(mockResponse);

            req.body = mockCustomerWithCompanies;

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response, data: {}): void =>
                {
                    res.status(201).send(data);
                });

            await controller.onboardHandler(req as CustomRequest, res as unknown as Response, next);

            expect(mockCustomerInstance.$set).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("resendOnboardingEmailHandler", (): void =>
    {
        it("should handle successful self onboarding resendOnboardingEmailHandler", async (): Promise<void> =>
        {
            jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
                publish: jest.fn()
            } as unknown as RabbitManager);

            serviceMock.resendOnboardingEmail.mockResolvedValue(mockCustomer);

            req.params = { customerId: "12345" };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response, data: {}): void =>
                {
                    res.status(201).send(data);
                });

            await controller.resendOnboardingEmailHandler(req as CustomRequest, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchCurrentStateByIdHandler", (): void =>
    {
        it("should call handleSuccessResponse when the service resolves", async (): Promise<void> =>
        {
            const mockCustomer = { id: "12345", email: "john.doe@example.com" };

            serviceMock.fetchCurrentStateByEmail.mockResolvedValue(mockCustomer);

            req.params = { email: "john.doe@example.com" };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response, data: Partial<ICustomer>): void =>
                {
                    res.status(200).send(data);
                });

            await controller.fetchCurrentStateByIdHandler(req as CustomRequest, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("deleteHandler", (): void =>
    {
        it("should handle successful customer deletion", async (): Promise<void> =>
        {
            const mockResponse = {
                id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
            };
            serviceMock.delete.mockResolvedValue(mockResponse);
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send(mockResponse);
                });

            await controller.deleteHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("updateHandler", (): void =>
    {
        it("should handle successful customer update", async (): Promise<void> =>
        {
            serviceMock.update.mockResolvedValue(mockCustomer);
            req.body = { first_name: "Luso" };
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.updateHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchByIdHandler", (): void =>
    {
        it("should handle successful fetch by ID", async (): Promise<void> =>
        {
            serviceMock.fetchById.mockResolvedValue(mockCustomer);
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.fetchByIdHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchAllHandler", (): void =>
    {
        it("should handle successful fetch all customers", async (): Promise<void> =>
        {
            const mockResult: IPaginatedResult<any> = {
                data: [{ id: "123", name: "John Doe", stripe_account:"reviro" }],
                pages: {
                    current: 1,
                    hasNext: false,
                    hasPrev: false,
                    next: 0,
                    prev: 0,
                    total_pages: 1,
                    total_items: 1
                }
            };

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            req.query = { page: "1", limit: "10" };

            serviceMock.fetchAll.mockResolvedValue(mockResult);

            (Customer.count as jest.Mock).mockResolvedValue(1);

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("buildSelfOnboardingURLHandler", (): void =>
    {
        const mockValidParams = {
            stripe_key: "mock_stripe_key",
            some_other_param: "mock_value"
        };

        it("should return a valid response when buildSelfOnboardingURL is successful", async (): Promise<void> =>
        {
            const mockResponse: IAdversusResponse = {
                self_onboarding_url: "http://mockurl.com"
            };

            serviceMock.buildSelfOnboardingURL = jest.fn().mockResolvedValue(mockResponse);
            FilterUtils.filterValidObjectValues = jest.fn().mockReturnValue(mockValidParams);
            PaymentUtils.reconstructPeriods = jest.fn().mockReturnValue([{ period: "1", amount: 100 }]);

            jest.spyOn(CustomerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201).send(mockCustomer);
                });

            await controller.buildSelfOnboardingURLHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalled();

            expect(StripeServiceImpl.getInstance().getPrice).toHaveBeenCalledWith({
                id: req.body.price_id,
                stripe_account: req.body.stripe_account
            });
        });
    });

    describe("errorHandler", (): void =>
    {
        const errorMessage = "Some error occurred";

        it("should log an error and call next if an error occurs in service.create", async (): Promise<void> =>
        {
            const createSpy = jest.spyOn(Customer, "create").mockRejectedValue(new Error("Test error"));

            req.body = { password: "testpassword" };

            await controller.createHandler(req as Request, res as unknown as Response, next);

            expect(createSpy).toHaveBeenCalled();
            expect(next).toHaveBeenCalled();
        });

        it("should log an error and call next if an error occurs in service.onboard", async (): Promise<void> =>
        {
            req.body = { password: "testpassword" };

            await controller.onboardHandler(req as CustomRequest, res as unknown as Response, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if the service.fetchById throws an error", async (): Promise<void> =>
        {
            serviceMock.fetchById = jest.fn().mockRejectedValue(new Error(errorMessage));

            Customer.findByPk = jest.fn().mockResolvedValue(null);

            await controller.fetchByIdHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it("should call next with an error if the service.selfOnboard throws an error", async (): Promise<void> =>
        {
            serviceMock.selfOnboard = jest.fn().mockRejectedValue(new Error(errorMessage));

            const selfOnboardMock = jest.fn().mockRejectedValue(new Error("Test error"));
            Customer.create = jest.fn().mockResolvedValue({ destroy: selfOnboardMock });

            await controller.selfOnboardHandler(req as CustomRequest, res as Response, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if the service.delete throws an error", async (): Promise<void> =>
        {
            serviceMock.delete = jest.fn().mockRejectedValue(new Error(errorMessage));

            const destroyMock = jest.fn().mockRejectedValue(new Error("Test error"));
            Customer.findByPk = jest.fn().mockResolvedValue({ destroy: destroyMock });

            await controller.deleteHandler(req as Request, res as Response, next);

            expect(destroyMock).toHaveBeenCalled();
            expect(next).toHaveBeenCalled();
        });

        it("should handle errors in resendOnboardingEmailHandler", async (): Promise<void> =>
        {
            const serverErrorMessage = "customer_id is required";
            serviceMock.resendOnboardingEmail = jest.fn().mockRejectedValue(new Error(errorMessage));
            serviceMock.fetchById = jest.fn().mockRejectedValue(new Error(errorMessage));
            const resendOnboardingEmailMock = jest.fn().mockRejectedValue(new Error("Test error"));

            Customer.findByPk = jest.fn().mockResolvedValue({
                resendOnboardingEmail: resendOnboardingEmailMock,
                toJSON: jest.fn().mockReturnValue({ resendOnboardingEmail: resendOnboardingEmailMock })
            });

            const error = new Error(serverErrorMessage);
            error.name = "ServerError";
            await controller.resendOnboardingEmailHandler(req as CustomRequest, res as unknown as Response, next);

            expect(next).toHaveBeenCalled();
            expect(next).toHaveBeenCalledWith(expect.any(ServerError));
        });

        it("should call next with error on failure", async (): Promise<void> =>
        {
            const fetchAll = jest.spyOn(Customer, "findAndCountAll").mockRejectedValue(new Error("Test error"));

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(fetchAll).toHaveBeenCalled();
            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if the service.fetchCurrentStateByEmail throws an error", async (): Promise<void> =>
        {
            serviceMock.fetchCurrentStateByEmail = jest.fn().mockRejectedValue(new Error(errorMessage));

            const fetchCurrentStateByEmailMock = jest.fn().mockRejectedValue(new Error("Test error"));
            Customer.findOne = jest.fn().mockResolvedValue({ fetchCurrentStateByEmailMock: fetchCurrentStateByEmailMock });

            await controller.fetchCurrentStateByIdHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalled();
        });

        it("should handle error when buildSelfOnboardingURL fails", async (): Promise<void> =>
        {
            const mockError = new Error("Something went wrong");

            serviceMock.buildSelfOnboardingURL = jest.fn().mockRejectedValue(mockError);
            PaymentUtils.reconstructPeriods = jest.fn();
            await controller.buildSelfOnboardingURLHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if the service.update throws an error", async (): Promise<void> =>
        {
            serviceMock.update = jest.fn().mockRejectedValue(new Error(errorMessage));

            const updateMock = jest.fn().mockRejectedValue(new Error("Test error"));
            Customer.findByPk = jest.fn().mockResolvedValue({ update: updateMock });

            await controller.updateHandler(req as Request, res as Response, next);

            expect(updateMock).toHaveBeenCalled();
            expect(next).toHaveBeenCalled();
        });
    });
});

