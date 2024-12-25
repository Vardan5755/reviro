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
import { NextFunction, Request, Response } from "express";

const mockCustomer: ICustomer = {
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

jest.mock("@config/db/PostgresManager");

jest.mock("../../../../../../../../utils/file/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@config/db/models/Customer", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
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
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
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
            }),
            update: jest.fn().mockResolvedValue({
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
                        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        first_name: "John",
                        last_name: "Doe",
                        phone_number: "+37499999999",
                        email: "john.doe@example.com",
                        gender: "Male",
                        landline_number: "1234567890",
                        source_of_client: "Referral",
                        responsible_sales_agent: "Agent Smith",
                        business_goals: ["Increase Revenue"],
                        lead_id: "lead_456",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ],
            count: 1
        })
    };
});

jest.mock("@config/db/models/Company", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            website: "https://businesssolutions.com",
            nature_of_business: "Business",
            size: "size2",
            image: "bbb",
            name: "Example Company",
            address: "123 Main St, City, Country",
            created_at: 1733555396353,
            updated_at: 1733555396353,
            subscription: { periods: ["asdasdasd"] },
            dataValues: {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                website: "https://businesssolutions.com",
                nature_of_business: "Business",
                size: "size2",
                image: "bbb",
                name: "Example Company",
                address: "123 Main St, City, Country",
                subscription: { periods: [] },
                created_at: 1733555396353,
                updated_at: 1733555396353
            },
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                website: "https://businesssolutions.com",
                nature_of_business: "Business",
                size: "size2",
                image: "bbb",
                name: "Example Company",
                address: "123 Main St, City, Country",
                subscription: { periods: [] },
                created_at: 1733555396353,
                updated_at: 1733555396353
            })
        })
    };
});

jest.mock("@config/db/models/Location", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
            location_id: "location_123",
            subscription: {
                subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
                status: "active",
                duration: "6 months",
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
            updated_at: 1733555396353,
            dataValues: {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                address: "456 Secondary St",
                city: "Yerevan",
                country: "Armenia",
                created_at: 1733555396353,
                updated_at: 1733555396353
            },
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                place_id: "place_123",
                slug: "456-business-ave-new-york",
                shipping: {
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    shipping_id: "421efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    street: "123 Main St",
                    city: "Yerevan",
                    country: "Armenia",
                    postcode: "0001",
                    created_at: 1733555396353,
                    updated_at: 1733555396353
                },
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                subscription: {
                    subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    status: "active",
                    duration: "6 months",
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
            })
        }),
        bulkCreate: jest.fn().mockResolvedValue([
            {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                place_id: "place_123",
                slug: "456-business-ave-new-york",
                name: "Example Company",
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
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                subscription: {
                    subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    status: "active",
                    duration: "6 months",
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
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                address: "456 Secondary St",
                city: "Yerevan",
                country: "Armenia",
                created_at: 1733555396353,
                updated_at: 1733555396353,
                toJSON: jest.fn().mockReturnValue({
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    place_id: "place_123",
                    slug: "456-business-ave-new-york",
                    name: "Example Company",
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
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    subscription: {
                        subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        location_id: "533efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        status: "active",
                        duration: "6 months",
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
                    location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                    address: "456 Secondary St",
                    city: "Yerevan",
                    country: "Armenia",
                    created_at: 1733555396353,
                    updated_at: 1733555396353
                })
            }
        ])

    };
});

jest.mock("@config/db/models/Subscription", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
            status: "active",
            duration: "6 months",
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
            dataValues: {
                subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                status: "active",
                duration: "6 months",
                plan: "premium",
                start_date: 1733490976943,
                billing_start_date: 1736082976943,
                periods: [
                    "asdasd",
                    "Asdad"
                ],
                licence_fee: "59.9",
                currency: "eur",
                end_date: "2025-01-01",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                licence_billing_cycle: "monthly",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                created_at: 1733555396353,
                updated_at: 1733555396353
            },
            toJSON: jest.fn().mockReturnValue({
                subscription_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                status: "active",
                duration: "6 months",
                plan: "premium",
                start_date: 1733490976943,
                billing_start_date: 1736082976943,
                licence_fee: "59.9",
                currency: "eur",
                end_date: "2025-01-01",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "8afc0335-8e86-4068-814d-e52a0b150784",
                licence_billing_cycle: "monthly",
                created_at: 1733555396353,
                updated_at: 1733555396353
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

describe("CustomerControllerImpl", (): void =>
{
    let serviceMock: jest.Mocked<CustomerService>;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: jest.Mock<NextFunction>;
    let controller: CustomerControllerImpl;

    beforeEach((): void =>
    {
        serviceMock = {
            create: jest.fn(),
            onboard: jest.fn(),
            delete: jest.fn(),
            update: jest.fn(),
            fetchById: jest.fn(),
            fetchAll: jest.fn()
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
        next = jest.fn();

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
            expect(mockCustomerInstance.$set).toHaveBeenCalledWith("roles", [mockRoleInstance], { transaction: undefined });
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

            jest.spyOn(Customer, "create").mockResolvedValue(mockCustomerInstance as any);

            const mockCustomerWithCompanies = {
                customer: mockCustomer,
                companies: [
                    {
                        name: "John Doe Ltd",
                        image: null,
                        website: "https://johndoe.com",
                        nature_of_business: "Software Development",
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
                                place_id: "place_123",
                                slug: "456-business-ave-new-york",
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
                            duration: "6 months",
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
        it("should handle errors during fetch all customers", async (): Promise<void> =>
        {
            const mockError = new Error("\"pages.total_items\" is required");
            mockError.name = "ValidationError";

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(mockError);
        });

        it("should handle successful fetch all customers", async (): Promise<void> =>
        {
            const mockResult: IPaginatedResult<any> = {
                data: [{ id: "123", name: "John Doe" }],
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
});

