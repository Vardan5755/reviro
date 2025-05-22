import {IById} from "@common/io/ICustomService";
import Company from "@config/db/models/Company";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {ValidationError} from "@errors/ValidationError";
import {CompanyServiceImpl} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import {ICompany} from "@modules/company-service/services/io/ICompany";
import {LocationServiceImpl} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {ICreatePayment} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {StripeServiceImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {
    ICreateSubscriptionParams,
    IPrice,
    IStripeEntity,
    LicenceBillingCycle,
    StripeEntityValidationTypes
} from "@modules/payment-service/services/stripe/io/IStripe";
import {StripeService} from "@modules/payment-service/services/stripe/StripeService";
import {PaymentDataValidator} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {createLogger} from "@utils/logger/Log";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {StripePaginationParams} from "@utils/pagination/stripe/io/IStripePagination";
import {StripePaginationUtils} from "@utils/pagination/stripe/StripePaginationUtils";
import {ValidationResult} from "joi";
import pino from "pino";
import Stripe from "stripe";
import {NumberFormatter} from "@utils/formatter/number/NumberFormatter";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@modules/company-service/services/company/impl/CompanyServiceImpl");

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

jest.mock("node-cron", () => ({
    schedule: jest.fn(() => ({
        stop: jest.fn()
    }))
}));

describe("StripeServiceImpl", (): void => {
    let stripeService: StripeServiceImpl;
    let mockStripeClient: any;
    const validationError = {
        error: {
            message: "Invalid request body",
            name: "ValidationError",
            isJoi: false,
            details: [],
            annotate: function (): string {
                throw new Error("Function not implemented.");
            },
            _original: undefined
        },
        value: undefined
    } as ValidationResult;
    const pricesData = {
        object: "as",
        active: true,
        type: "one_time",
        billing_scheme: "per_unit",
        currency: "usd",
        unit_amount: 12
    };
    const body: ICreatePayment = {
        email: "test@example.com",
        name: "Test User",
        first_name: "Test",
        last_name: "User",
        phone: "1234567890",
        billing: {city: "City", country: "Country", postcode: "12345", vat_number: "VAT123"}
    } as any;

    beforeEach((): void => {
        stripeService = StripeServiceImpl.getInstance() as StripeServiceImpl;

        mockStripeClient = {
            customers: {
                create: jest.fn()
            },
            subscriptions: {
                retrieve: jest.fn().mockResolvedValue({
                    id: "sub_123",
                    items: {data: [{id: "item_123", quantity: 1}]}
                }),
                update: jest.fn().mockResolvedValue({}),
                create: jest.fn()
            },
            invoices: {
                create: jest.fn().mockResolvedValue({id: "invoice_123"}),
                list: jest.fn().mockResolvedValue({
                    data: [
                        {id: "invoice_1"},
                        {id: "invoice_2"}
                    ],
                    has_more: false,
                    object: "list",
                    url: "/v1/invoices"
                })
            },
            products: {
                create: jest.fn().mockResolvedValue({
                    id: "prod_123",
                    name: "Test Location"
                })
            },
            prices: {
                retrieve: jest.fn(),
                list: jest.fn()
            },
            billingPortal: {
                sessions: {
                    create: jest.fn().mockResolvedValue({
                        url: "http://test-portal-url.com"
                    })
                }
            },
            invoiceItems: {
                create: jest.fn()
            },
            coupons: {
                create: jest.fn()
            }
        };

        jest.spyOn(stripeService["stripeManager"], "stripeClient")
            .mockReturnValue(mockStripeClient);
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: StripeService = StripeServiceImpl.getInstance();
            const instance2: StripeService = StripeServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): StripeServiceImpl => new StripeServiceImpl((): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("StripeServiceImpl - filterZeroDollarInvoices", (): void => {

        it("should filter out invoices where all amounts are zero", (): void => {
            const invoices = [
                {
                    amount_due: 0,
                    amount_paid: 0,
                    amount_remaining: 0,
                    amount_shipping: 0
                } as Stripe.Invoice
            ];

            const result = stripeService["filterZeroDollarInvoices"](invoices);

            expect(result).toHaveLength(0);
        });

        it("should keep invoices where at least one amount is non-zero", (): void => {
            const invoices = [
                {
                    amount_due: 0,
                    amount_paid: 100,
                    amount_remaining: 0,
                    amount_shipping: 0
                } as Stripe.Invoice
            ];

            const result = stripeService["filterZeroDollarInvoices"](invoices);

            expect(result).toHaveLength(1);
            expect(result[0].amount_paid).toBe(100);
        });

    })

    describe("StripeServiceImpl - createDiscountCoupon", (): void => {
        it("should create a discount coupon with the correct amount and currency", async (): Promise<void> => {
            const stripeAccount = "acct_123";
            const discountAmount = 20;

            const mockCoupon = {id: "coupon_123"};
            mockStripeClient.coupons.create.mockResolvedValue(mockCoupon);

            const result = await stripeService["createDiscountCoupon"](stripeAccount, discountAmount);

            expect(mockStripeClient.coupons.create).toHaveBeenCalledWith({
                amount_off: 2000,
                currency: "EUR"
            });

            expect(result.id).toBe("coupon_123");
        });
    });

    describe("StripeServiceImpl - filterPrices", (): void => {
        it("should throw an error for invalid licenceBillingCycle", (): void => {
            const invalidBillingCycle = "invalid_cycle";
            const prices = [{
                id: "price_1",
                unit_amount: 1000,
                recurring: {interval: "month", interval_count: 1}
            }] as IPrice[];

            expect((): IPrice[] => stripeService["filterPrices"](prices, invalidBillingCycle))
                .toThrow(new ServerError(ServerError.INTERNAL, `Invalid billing cycle: ${invalidBillingCycle}`));
        });

        it("should correctly filter prices based on billing cycle", (): void => {
            const prices = [
                {id: "price_1", unit_amount: 1000, recurring: "month", ...pricesData},
                {id: "price_2", unit_amount: 2000, recurring: "year", ...pricesData},
                {id: "price_3", unit_amount: 1500, recurring: "month", ...pricesData},
                {id: "price_4", unit_amount: 3000, recurring: "month", ...pricesData}
            ] as unknown as IPrice[];

            const licenceBillingCycle = LicenceBillingCycle.MONTHLY;

            const filteredPrices: IPrice[] = stripeService["filterPrices"](prices, licenceBillingCycle);

            expect(filteredPrices).toHaveLength(4);
            expect(filteredPrices[0].id).toBe("price_1");
            expect(filteredPrices[1].id).toBe("price_2");
        });

        it("should handle missing recurring property", (): void => {
            const prices = [
                {id: "price_1", unit_amount: 1000, recurring: "month", ...pricesData},
                {id: "price_2", unit_amount: 2000, recurring: null}
            ] as IPrice[];

            const licenceBillingCycle = LicenceBillingCycle.MONTHLY;

            const filteredPrices: IPrice[] = stripeService["filterPrices"](prices, licenceBillingCycle);

            expect(filteredPrices).toHaveLength(1);
            expect(filteredPrices[0].id).toBe("price_1");
        });
    });

    describe("StripeServiceImpl - listAllPrices", (): void => {
        it("should list all prices when there is a single page of results", async (): Promise<void> => {
            const stripeAccount = "acct_123";

            const mockPriceResponse = {
                data: [
                    {id: "price_1", ...pricesData},
                    {id: "price_2", ...pricesData}
                ],
                has_more: false
            };
            mockStripeClient.prices.list.mockResolvedValue(mockPriceResponse);

            const result: IPrice[] = await stripeService["listAllPrices"](stripeAccount, "123");

            expect(result).toHaveLength(2);
            expect(result[0].id).toBe("price_1");
            expect(result[1].id).toBe("price_2");

            expect(mockStripeClient.prices.list).toHaveBeenCalledWith({
                active: true,
                limit: 100,
                expand: ["data.recurring"],
                product: "123"
            });
        });

        it("should handle pagination and list all prices across multiple pages", async (): Promise<void> => {
            const stripeAccount = "acct_123";

            const firstPageResponse = {
                data: [
                    {id: "price_1", ...pricesData},
                    {id: "price_2", ...pricesData}
                ],
                has_more: true
            };
            const secondPageResponse = {
                data: [
                    {id: "price_3", ...pricesData},
                    {id: "price_4", ...pricesData}
                ],
                has_more: false
            };

            mockStripeClient.prices.list
                .mockResolvedValueOnce(firstPageResponse)
                .mockResolvedValueOnce(secondPageResponse);

            const result: IPrice[] = await stripeService["listAllPrices"](stripeAccount, "123");

            expect(result).toHaveLength(4);
            expect(result[0].id).toBe("price_1");
            expect(result[1].id).toBe("price_2");
            expect(result[2].id).toBe("price_3");
            expect(result[3].id).toBe("price_4");

            expect(mockStripeClient.prices.list).toHaveBeenCalledTimes(2);
            expect(mockStripeClient.prices.list).toHaveBeenNthCalledWith(1, {
                active: true,
                limit: 100,
                expand: ["data.recurring"],
                product: "123"
            });
            expect(mockStripeClient.prices.list).toHaveBeenNthCalledWith(2, {
                active: true,
                limit: 100,
                starting_after: "price_2",
                expand: ["data.recurring"],
                product: "123",
            });
        });
    });

    describe("StripeServiceImpl - createSubscription", (): void => {
        const mainParams: ICreateSubscriptionParams = {
            stripeCustomerId: "cus_123",
            priceId: "price_123",
            totalAmount: 100,
            durationInMonths: 12,
            stripeAccount: "acct_123",
            quantity: 1,
            trialDays: 30,
            totalDiscount: 0,
            baseTotalPrice: 100
        };

        it("should create a subscription with no discount or trial", async (): Promise<void> => {
            const params: ICreateSubscriptionParams = {
                ...mainParams,
                trialDays: 0
            };

            mockStripeClient.subscriptions.create.mockResolvedValue({
                id: "sub_123",
                customer: "cus_123",
                items: [{price: {id: "price_123"}, quantity: 1}],
                metadata: {
                    total_amount: "100.00",
                    duration: "12",
                    unit_amount: "8.33"
                }
            });

            const result = await stripeService["createSubscription"](params);

            expect(mockStripeClient.subscriptions.create).toHaveBeenCalledWith(expect.objectContaining({
                customer: "cus_123",
                items: [{price: "price_123", quantity: 1}],
                metadata: {
                    total_amount: "100.00",
                    duration: "12",
                    unit_amount: "8.33"
                }
            }));
            expect(result.id).toBe("sub_123");
        });

        it("should create a subscription with a trial period", async (): Promise<void> => {
            mockStripeClient.subscriptions.create.mockResolvedValue({
                id: "sub_123",
                customer: "cus_123",
                items: [{price: {id: "price_123"}, quantity: 1}],
                trial_end: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
                metadata: {
                    total_amount: "100.00",
                    duration: "12",
                    unit_amount: "8.33",
                    trial_days: "30",
                    needs_trial_backcharge: "true"
                }
            });

            const result = await stripeService["createSubscription"](mainParams);

            expect(mockStripeClient.subscriptions.create).toHaveBeenCalledWith(expect.objectContaining({
                trial_end: expect.any(Number),
                metadata: expect.objectContaining({
                    trial_days: "30",
                    needs_trial_backcharge: "true"
                })
            }));
            expect(result.id).toBe("sub_123");
        });

        it("should create a subscription with a discount coupon", async (): Promise<void> => {
            const params: ICreateSubscriptionParams = {
                ...mainParams,
                totalAmount: 80,
                totalDiscount: 20
            };

            const mockCoupon = {id: "coupon_123"};
            jest.spyOn(stripeService as any, "createDiscountCoupon").mockResolvedValue(mockCoupon);

            mockStripeClient.subscriptions.create.mockResolvedValue({
                id: "sub_123",
                customer: "cus_123",
                items: [{price: {id: "price_123"}, quantity: 1}],
                discounts: [{coupon: mockCoupon.id}],
                metadata: {
                    total_amount: "80.00",
                    duration: "12",
                    unit_amount: "6.67"
                }
            });

            const result = await stripeService["createSubscription"](params);

            expect(stripeService["createDiscountCoupon"]).toHaveBeenCalledWith("acct_123", 20);
            expect(mockStripeClient.subscriptions.create).toHaveBeenCalledWith(expect.objectContaining({
                discounts: [{coupon: "coupon_123"}]
            }));
            expect(result.id).toBe("sub_123");
        });
    });

    describe("StripeServiceImpl - createStripeCustomer", (): void => {
        const mockCustomer: Stripe.Customer = {id: "cus_789"} as any;

        it("should return stripe_customer_id if provided in body", async (): Promise<void> => {
            const body: ICreatePayment = {stripe_customer_id: "cus_123"} as any;
            const result: IStripeEntity = await stripeService.createStripeCustomer(body);
            expect(result).toEqual({id: "cus_123"});
        });

        it("should return existing stripe_customer_id from company if available", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockResolvedValue({stripe_customer_id: "cus_456"})
            });

            const body: ICreatePayment = {company_id: "company123"} as any;
            const result: IStripeEntity = await stripeService.createStripeCustomer(body);
            expect(result).toEqual({id: "cus_456"});
        });

        it("should create a new stripe customer if company_id exists but no stripe_customer_id", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockResolvedValue({}),
                update: jest.fn()
            });

            mockStripeClient.customers.create.mockResolvedValue(mockCustomer);

            const result: IStripeEntity = await stripeService.createStripeCustomer(body);

            expect(mockStripeClient.customers.create).toHaveBeenCalledWith(expect.objectContaining({
                email: "test@example.com",
                name: "Test User",
                phone: "1234567890"
            }));

            expect(CompanyServiceImpl.getInstance().update).toHaveBeenCalled();

            expect(result).toEqual(mockCustomer);
        });

        it("should include tax data if billing.vat_number exists", async (): Promise<void> => {
            mockStripeClient.customers.create.mockResolvedValue(mockCustomer);

            await stripeService.createStripeCustomer(body);

            expect(mockStripeClient.customers.create).toHaveBeenCalledWith(expect.objectContaining({
                tax_id_data: [{type: "eu_vat", value: "VAT123"}]
            }));
        });

        it("should throw ServerError on failure", async (): Promise<void> => {
            mockStripeClient.customers.create.mockRejectedValue(new Error("Stripe API Error"));

            await expect(stripeService.createStripeCustomer(body)).rejects.toThrow(ServerError);
        });
    });

    it("should throw a ValidationError when validation fails", (): void => {
        const mockValidationError = {error: {message: "Validation failed"}, value: null};

        jest.spyOn(PaymentDataValidator, "customerOutputValidate").mockReturnValue(mockValidationError as any);

        const invalidModel = {};

        expect((): void => {
            stripeService["validate"](invalidModel, StripeEntityValidationTypes.CUSTOMER);
        }).toThrow(new ValidationError(ValidationError.OUTPUT, "Validation failed"));
    });

    describe("StripeServiceImpl - createStripeCustomers", (): void => {
        const payments: ICreatePayment[] = [
            {email: "user1@example.com"} as any,
            {email: "user2@example.com"} as any
        ];

        beforeEach((): void => {
            jest.spyOn(stripeService, "createStripeCustomer").mockResolvedValue({id: "cus_123"});
        });

        it("should call createStripeCustomer for each payment", async (): Promise<void> => {
            await stripeService.createStripeCustomers(payments);

            expect(stripeService.createStripeCustomer).toHaveBeenCalledTimes(2);
            expect(stripeService.createStripeCustomer).toHaveBeenCalledWith(payments[0]);
            expect(stripeService.createStripeCustomer).toHaveBeenCalledWith(payments[1]);
        });

        it("should throw an error if createStripeCustomer fails for any payment", async (): Promise<void> => {
            jest.spyOn(stripeService, "createStripeCustomer")
                .mockResolvedValueOnce({id: "cus_123"})
                .mockRejectedValueOnce(new Error("Stripe Error"));

            await expect(stripeService.createStripeCustomers(payments)).rejects.toThrow("Stripe Error");

            expect(stripeService.createStripeCustomer).toHaveBeenCalled();
        });
    });

    describe("StripeServiceImpl - createCompanySubscription", (): void => {
        const paymentData: ICreatePayment = {
            company_id: "company_1",
            subscription: {
                price_id: "price_1",
                licence_fee: 100,
                licence_billing_cycle: "monthly",
                trial_duration: 0,
                duration: 0,
                start_date: 0,
                currency: "",
                social_contribution_fee: ""
            },
            locations: [
                {startup_box: false},
                {startup_box: true}
            ],
            periods: [
                {period: "1", amount: 50},
                {period: "2", amount: 90}
            ],
            locationsCount: 3,
            stripe_account: "acct_1"
        } as ICreatePayment;

        it("should throw an error if subscription creation fails", async (): Promise<void> => {
            jest.spyOn(stripeService, "createStripeCustomer").mockResolvedValue({
                id: "cus_1",
                email: "test@example.com"
            } as IStripeEntity);

            const createSubscriptionError = new Error("Stripe error");
            jest.spyOn(stripeService as any, "createSubscription").mockRejectedValue(createSubscriptionError);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                update: jest.fn().mockResolvedValue(undefined)
            });

            await expect(stripeService.createCompanySubscription(paymentData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to create subscription: Stripe error")
            );
        });

        it("should create a company subscription successfully", async (): Promise<void> => {

            const createSubscriptionSpy = jest.spyOn(stripeService as any, "createSubscription").mockResolvedValue({
                id: "sub_123",
                customer: "cus_1",
                items: [{price: {id: "price_1"}}],
                status: "active"
            } as unknown as Stripe.Subscription);

            const companyServiceUpdateSpy = (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                update: jest.fn().mockResolvedValue(undefined),
                fetchById: jest.fn().mockResolvedValue({stripe_customer_id: "cus_1"}),
            });

            await stripeService.createCompanySubscription(paymentData);

            expect(createSubscriptionSpy).toHaveBeenCalledWith({
                stripeCustomerId: "cus_1",
                priceId: "price_1",
                totalAmount: 30,
                durationInMonths: 1,
                stripeAccount: "acct_1",
                quantity: 3,
                trialDays: 0,
                baseTotalPrice: 100,
                totalDiscount: 70
            });

            expect(companyServiceUpdateSpy).toHaveBeenCalled();
        });

        it("should calculate the correct total discount based on phases", async (): Promise<void> => {
            jest.spyOn(stripeService, "createStripeCustomer").mockResolvedValue({
                id: "cus_1",
                email: "test@example.com"
            } as IStripeEntity);

            jest.spyOn(stripeService as any, "createSubscription").mockResolvedValue({
                id: "sub_123",
                customer: "cus_1",
                items: [{price: {id: "price_1"}}],
                status: "active"
            } as unknown as Stripe.Subscription);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                update: jest.fn().mockResolvedValue(undefined)
            });

            await stripeService.createCompanySubscription(paymentData);

            expect(stripeService["createSubscription"]).toHaveBeenCalled();
        });
    });

    describe("StripeServiceImpl - processChunk", (): void => {
        const company = {
            name: "Test Company",
            stripe_account: "acct_123",
            stripe_customer_id: "cus_123",
            customer_id: "cus_123"
        } as ICompany;

        const totalCharge = 100;


        it("should skip invoice creation if totalCharge is greater than 0", async (): Promise<void> => {
            const totalCharge = 0;

            await stripeService["processChunk"](company, totalCharge);

            expect(logger.info).toHaveBeenCalledWith(`No charge for ${company.name}, skipping.`);

            expect(mockStripeClient.invoiceItems.create).not.toHaveBeenCalled();
            expect(mockStripeClient.invoices.create).not.toHaveBeenCalled();
        });

        it("should create invoice when totalCharge is greater than 0", async (): Promise<void> => {

            mockStripeClient.invoiceItems.create.mockResolvedValue({});
            mockStripeClient.invoices.create.mockResolvedValue({
                id: "invoice_123",
                customer: "cus_123",
                amount_due: totalCharge
            });

            await stripeService["processChunk"](company, totalCharge);

            expect(mockStripeClient.invoiceItems.create).toHaveBeenCalledWith({
                customer: company.stripe_customer_id,
                amount: totalCharge,
                currency: "eur",
                description: "Charges for reviews across locations for last month"
            });

            expect(mockStripeClient.invoices.create).toHaveBeenCalledWith({
                customer: company.customer_id,
                auto_advance: true
            });

            expect(logger.info).toHaveBeenCalledWith(`Invoice created for ${company.name}: invoice_123`);
        });

        it("should log an error if invoice creation fails", async (): Promise<void> => {

            mockStripeClient.invoiceItems.create.mockResolvedValue({});

            mockStripeClient.invoices.create.mockRejectedValue(new Error("Stripe API error"));

            await stripeService["processChunk"](company, totalCharge);

            expect(mockStripeClient.invoices.create).toHaveBeenCalled();
            expect(logger.error).toHaveBeenCalledWith(`Failed to create invoice for ${company.name} with error: Stripe API error`);
        });
    });

    describe("StripeServiceImpl - processMonthlyInvoices", (): void => {
        const paginatedCompanies = {
            data: [
                {
                    company_id: "company_1",
                    name: "Company 1",
                    stripe_customer_id: "cus_1",
                    locations: [
                        {
                            location_id: "loc_1",
                            reviewCount: 5
                        }
                    ],
                    subscription: {
                        social_contribution_fee: "10.00"
                    }
                }
            ],
            pages: {hasNext: false, next: 2}
        };

        it("should process companies and create invoices successfully", async (): Promise<void> => {
            jest.spyOn(PaginationUtils, "paginate").mockResolvedValue(paginatedCompanies as any);

            const processChunkSpy = jest.spyOn(stripeService as any, "processChunk").mockResolvedValue(undefined);

            await stripeService["processMonthlyInvoices"]();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Company,
                expect.objectContaining({
                    page: 2,
                    limit: 500,
                    sortBy: "company_id",
                    sortOrder: "ASC"
                }),
                expect.anything()
            );

            expect(processChunkSpy).toHaveBeenCalledWith(
                expect.objectContaining({name: "Company 1"}),
                expect.any(Number)
            );
        });

        it("should log an error when pagination fails", async (): Promise<void> => {
            const paginationError = new Error("Pagination error");
            jest.spyOn(PaginationUtils, "paginate").mockRejectedValue(paginationError);

            await expect(stripeService["processMonthlyInvoices"]()).rejects.toThrow(ServerError);

            expect(logger.error).toHaveBeenCalledWith("Failed to process monthly invoices: Pagination error");
        });

        it("should log an error when processChunk fails for a company", async (): Promise<void> => {
            jest.spyOn(PaginationUtils, "paginate").mockResolvedValue(paginatedCompanies as any);

            const processChunkError = new Error("Failed to create invoice");
            jest.spyOn(stripeService as any, "processChunk").mockRejectedValue(processChunkError);

            await stripeService["processMonthlyInvoices"]();

            expect(stripeService["processChunk"]).toHaveBeenCalledWith(
                expect.objectContaining({name: "Company 1"}),
                expect.any(Number)
            );

            expect(logger.error).toHaveBeenCalledWith("Failed to create invoice for Company 1 with error: Failed to create invoice");
        });
    });

    describe("StripeServiceImpl - fetchInvoices", (): void => {
        const pages = {
            current: 1,
            hasNext: true,
            hasPrev: false,
            next: 2,
            prev: 0,
            total_pages: 3,
            total_items: 15
        };

        const data = {
            object: "invoice",
            status: "paid",
            amount_due: 1,
            amount_paid: 1,
            amount_remaining: 1,
            amount_shipping: 1,
            currency: "usd",
            due_date: null,
            customer_email: "customer_email@example.com",
            customer_name: "customer_name",
            customer_phone: "customer_phone",
            description: "description",
            paid: true,
            created: 1
        };

        const mockInvoiceData = [
            {
                id: "invoice_1",
                ...data
            },
            {
                id: "invoice_2",
                ...data
            }
        ];
        beforeEach((): void => {
            jest.spyOn(StripePaginationUtils, "prepareStripeFetchOptions").mockReturnValue({
                status: "paid",
                limit: 0,
                page: 0
            });

            jest.spyOn(StripePaginationUtils, "paginate").mockResolvedValue({
                data: [
                    {id: "invoice_1"},
                    {id: "invoice_2"}
                ],
                pages: pages
            });
        });

        it("should fetch invoices with pagination and status filtering", async (): Promise<void> => {
            const body: Partial<IById> = {stripe_customer_id: "customer_123"};
            const params: StripePaginationParams = {page: 1, limit: 10, status: "paid"};

            jest.spyOn(StripePaginationUtils, "paginate").mockResolvedValue({
                data: mockInvoiceData,
                pages: pages
            });

            jest.spyOn(mockStripeClient.invoices, "list").mockResolvedValue({
                data: mockInvoiceData,
                has_more: false,
                object: "list",
                url: "/v1/invoices"
            });

            await stripeService.fetchInvoices(body, params);

            expect(StripePaginationUtils.prepareStripeFetchOptions).toHaveBeenCalledWith(params);
            expect(StripePaginationUtils.paginate).toHaveBeenCalledWith(
                expect.any(Function),
                {status: "paid", limit: 0, page: 0},
                {customer: "customer_123", status: "paid"}
            );
        });

        it("should filter zero dollar invoices when should_filter is true", async (): Promise<void> => {
            const body: Partial<IById> = {stripe_customer_id: "customer_123"};
            const params: StripePaginationParams = {
                page: 1,
                limit: 10,
                status: "paid",
                should_filter: true
            };

            const mockPaginatedInvoices = {
                data: mockInvoiceData,
                pages: pages
            };

            jest.spyOn(StripePaginationUtils, "paginate").mockResolvedValue(mockPaginatedInvoices);

            jest.spyOn(mockStripeClient.invoices, "list").mockResolvedValue({
                data: mockInvoiceData,
                has_more: false,
                object: "list",
                url: "/v1/invoices"
            });

            const filterSpy = jest.spyOn(stripeService as any, "filterZeroDollarInvoices").mockReturnValue(mockInvoiceData);

            await stripeService.fetchInvoices(body, params);

            expect(filterSpy).toHaveBeenCalledWith(mockInvoiceData);
        });


        it("should handle error during invoice fetching", async (): Promise<void> => {
            const errorMessage = "Stripe API Error";

            jest.spyOn(StripePaginationUtils, "paginate").mockRejectedValue(new Error(errorMessage));

            const body: Partial<IById> = {stripe_customer_id: "customer_123"};
            const params: StripePaginationParams = {page: 1, limit: 10, status: "paid"};

            await expect(stripeService.fetchInvoices(body, params)).rejects.toThrow(errorMessage);

            expect(logger.error).toHaveBeenCalledWith(`Error during invoice fetching: ${errorMessage}`);
        });
    });

    describe("StripeServiceImpl - createOrUpdateCompanySubscription", (): void => {
        const payments: ICreatePayment[] = [{company_id: "company123"} as any];

        beforeEach((): void => {
            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue({
                fetchById: jest.fn()
            } as any);

            jest.spyOn(stripeService, "createCompanySubscription").mockResolvedValue(undefined);
        });

        it("should call createCompanySubscription when no existing subscription exists", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue({});

            await stripeService.createOrUpdateCompanySubscription(payments);

            expect(CompanyServiceImpl.getInstance().fetchById).toHaveBeenCalledWith(
                {id: "company123"},
                expect.objectContaining({attributes: ["stripe_subscription_id"]})
            );

            expect(stripeService.createCompanySubscription).toHaveBeenCalled();
        });


        it("should process all payments in the array", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock)
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({stripe_subscription_id: "sub_456"});

            const payments: ICreatePayment[] = [
                {company_id: "company123"} as any,
                {company_id: "company456"} as any
            ];

            await stripeService.createOrUpdateCompanySubscription(payments);

            expect(stripeService.createCompanySubscription).toHaveBeenCalled();
            expect(stripeService.createCompanySubscription).toHaveBeenCalledWith(payments[0], undefined);
        });

        it("should throw an error if fetchById fails", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(stripeService.createOrUpdateCompanySubscription(payments)).rejects.toThrow("Database error");
        });

        it("should throw an error if createCompanySubscription fails", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue({});
            jest.spyOn(stripeService, "createCompanySubscription").mockRejectedValue(new Error("Subscription error"));

            await expect(stripeService.createOrUpdateCompanySubscription(payments)).rejects.toThrow("Subscription error");
        });
    });

    describe("StripeServiceImpl - adjustLocationsMidSubscription", (): void => {
        const companyData = {
            stripe_subscription_id: "sub_123",
            stripe_account: "acct_456",
            stripe_customer_id: "cus_789"
        };

        const mockData = {
            id: "sub_123",
            items: {data: [{id: "item_001", quantity: 1}]}
        };

        beforeEach((): void => {
            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue({
                fetchById: jest.fn()
            } as any);
        });

        it("should throw an error if no active subscription is found", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue({});

            await expect(stripeService.adjustLocationsMidSubscription("company123"))
                .rejects.toThrow("No active subscription found for company company123");
        });

        it("should throw an error if retrieving subscription fails", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue(companyData);

            mockStripeClient.subscriptions.retrieve.mockRejectedValue(new Error("API error"));

            await expect(stripeService.adjustLocationsMidSubscription("company123", 1))
                .rejects.toThrow("Failed to retrieve subscription: API error");
        });

        it("should throw an error if location quantity drops below 1", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue(companyData);

            mockStripeClient.subscriptions.retrieve.mockResolvedValue(mockData);

            await expect(stripeService.adjustLocationsMidSubscription("company123", -2))
                .rejects.toThrow("Cannot reduce locations below 1. Current: 1, Tried to subtract: 2");
        });

        it("should update subscription, create invoice, and call chargeForStartupBox", async (): Promise<void> => {
            const loggerSpy = jest.spyOn(logger, "info").mockImplementation((): void => {
            });
            const chargeForStartupBoxMock = jest
                .spyOn(stripeService as any, "chargeForStartupBox")
                .mockResolvedValue({});

            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue({
                ...companyData,
                subscription: {}
            });

            mockStripeClient.subscriptions.retrieve.mockResolvedValue({
                id: "sub_123",
                items: {data: [{id: "item_001", quantity: 1}]}
            });

            mockStripeClient.subscriptions.update.mockResolvedValue({});

            const createInvoiceMock: any = mockStripeClient.invoices.create.mockResolvedValue({});

            await stripeService.adjustLocationsMidSubscription("company123", 2, [{id: "loc1"} as any]);

            expect(mockStripeClient.subscriptions.update).toHaveBeenCalledWith("sub_123", {
                proration_behavior: "create_prorations",
                items: [{id: "item_001", quantity: 3}]
            });

            expect(createInvoiceMock).toHaveBeenCalledWith({
                customer: companyData.stripe_customer_id,
                subscription: companyData.stripe_subscription_id,
                auto_advance: true,
                collection_method: "charge_automatically"
            });

            expect(chargeForStartupBoxMock).toHaveBeenCalledWith(
                {
                    subscription: {},
                    locations: [{id: "loc1"}],
                    stripe_account: companyData.stripe_account
                },
                companyData.stripe_customer_id
            );

            expect(loggerSpy).toHaveBeenCalledWith(
                `Subscription sub_123 updated successfully. New quantity: 3`
            );

            expect(loggerSpy).toHaveBeenCalledWith(
                `Invoice created for additional locations on subscription sub_123.`
            );

            loggerSpy.mockRestore();
            chargeForStartupBoxMock.mockRestore();
        });

        it("should throw ServerError if startup box charge creation fails", async (): Promise<void> => {
            const mockStripeAccount = "acct_test";
            const mockCustomerId = "cus_test";

            const paymentData: Partial<ICreatePayment> = {
                stripe_account: mockStripeAccount,
                subscription: {
                    currency: "eur",
                    duration: 0,
                    trial_duration: 0,
                    start_date: 0,
                    licence_fee: 0,
                    price_id: "",
                    social_contribution_fee: "",
                    licence_billing_cycle: ""
                },
                locations: [
                    {startup_box: true},
                    {startup_box: true}
                ]
            };

            const mockErrorMessage = "Simulated Stripe failure";

            jest.spyOn(mockStripeClient.invoiceItems, "create").mockRejectedValue(new Error(mockErrorMessage));

            jest.spyOn(stripeService["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient);

            await expect(stripeService["chargeForStartupBox"](paymentData, mockCustomerId)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to create startup box charge: ${mockErrorMessage}`)
            );
        });

        it("should throw an error if updating the subscription fails", async (): Promise<void> => {
            (CompanyServiceImpl.getInstance().fetchById as jest.Mock).mockResolvedValue(companyData);

            mockStripeClient.subscriptions.retrieve.mockResolvedValue(mockData);

            mockStripeClient.subscriptions.update.mockRejectedValue(new Error("Update failed"));

            await expect(stripeService.adjustLocationsMidSubscription("company123", 1))
                .rejects.toThrow("Failed to update subscription: Update failed");
        });
    });

    describe("StripeServiceImpl - createStripeProduct", (): void => {
        beforeEach((): void => {
            jest.spyOn(PaymentDataValidator, "validateCreateStripeProductRequestBody")
                .mockReturnValue({value: {location_id: "loc_123", stripe_account: "acct_456"}, error: null});

            jest.spyOn(LocationServiceImpl.getInstance(), "fetchById")
                .mockResolvedValue({id: "loc_123", location_id: "Test Location"} as any);
        });

        it("should create a Stripe product successfully", async (): Promise<void> => {
            const body = {};

            const result: IStripeEntity = await stripeService.createStripeProduct(body);

            expect(PaymentDataValidator.validateCreateStripeProductRequestBody).toHaveBeenCalledWith(body);
            expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith({id: "loc_123"});
            expect(mockStripeClient.products.create).toHaveBeenCalledWith({name: "Test Location"});

            expect(result).toEqual({id: "prod_123"});
        });

        it("should throw ValidationError if request body is invalid", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateCreateStripeProductRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.createStripeProduct({}))
                .rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));

            expect(PaymentDataValidator.validateCreateStripeProductRequestBody).toHaveBeenCalledWith({});
        });

        it("should throw ServerError if Stripe product creation fails", async (): Promise<void> => {
            jest.spyOn(stripeService["stripeManager"], "stripeClient")
                .mockReturnValue({
                    products: {
                        create: jest.fn().mockRejectedValue(new Error("Stripe API error"))
                    }
                } as any);

            await expect(stripeService.createStripeProduct({}))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, "Failed to create stripe product:  Stripe API error"));

            expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith({id: "loc_123"});
            expect(stripeService["stripeManager"].stripeClient).toHaveBeenCalledWith("acct_456");
        });
    });

    describe("StripeServiceImpl - createPlainStripeCustomer", (): void => {
        it("should return stripe_customer_id if provided directly in body", async (): Promise<void> => {
            const body = {stripe_customer_id: "cus_123"};
            const result = await stripeService.createPlainStripeCustomer(body);
            expect(result).toEqual({id: "cus_123"});
        });

        it("should return company stripe_customer_id if exists", async (): Promise<void> => {
            const body = {company_id: "company_1"};

            const mockCompany = {stripe_customer_id: "cus_from_company"};
            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue({
                fetchById: jest.fn().mockResolvedValue(mockCompany)
            } as any);

            const result = await stripeService.createPlainStripeCustomer(body);
            expect(result).toEqual({id: "cus_from_company"});
        });

        it("should create new customer if no stripe_customer_id and company has no stripe_customer_id", async (): Promise<void> => {
            const body = {
                email: "test@example.com",
                name: "Test User",
                phone: "1234567890",
                company_id: "company_2"
            };

            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue({
                fetchById: jest.fn().mockResolvedValue({})
            } as any);

            const mockCustomer = {id: "cus_created"};
            mockStripeClient.customers.create.mockResolvedValue(mockCustomer);

            const validateSpy = jest.spyOn<any, any>(stripeService, "validate").mockReturnValue({id: "cus_created"});

            const result = await stripeService.createPlainStripeCustomer(body);

            expect(mockStripeClient.customers.create).toHaveBeenCalledWith({
                email: body.email,
                name: body.name,
                phone: body.phone,
                metadata: {email: body.email}
            });
            expect(validateSpy).toHaveBeenCalledWith(mockCustomer);
            expect(result).toEqual({id: "cus_created"});
        });

        it("should create new customer when no company_id or stripe_customer_id", async (): Promise<void> => {
            const body = {
                email: "test@example.com",
                name: "Test User",
                phone: "1234567890"
            };

            const mockCustomer = {id: "cus_new"};
            mockStripeClient.customers.create.mockResolvedValue(mockCustomer);

            const validateSpy = jest.spyOn<any, any>(stripeService, "validate").mockReturnValue({id: "cus_new"});

            const result = await stripeService.createPlainStripeCustomer(body);
            expect(mockStripeClient.customers.create).toHaveBeenCalled();
            expect(validateSpy).toHaveBeenCalledWith(mockCustomer);
            expect(result).toEqual({id: "cus_new"});
        });

        it("should throw ServerError when customer creation fails", async (): Promise<void> => {
            const body = {
                email: "test@example.com",
                name: "Test User",
                phone: "1234567890"
            };

            mockStripeClient.customers.create.mockRejectedValue(new Error("Stripe API failure"));

            await expect(stripeService.createPlainStripeCustomer(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to create stripe plain customer:  Stripe API failure")
            );
        });
    });

    describe("StripeServiceImpl - getStripeCustomer", (): void => {
        const validationResult = {
            value: {stripe_account: "acct_123", id: "cus_123"},
            error: undefined
        };

        it("should throw ValidationError if request body is invalid", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetStripeCustomerRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.getStripeCustomer({}))
                .rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));
        });

        it("should return Stripe customer if retrieval is successful", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetStripeCustomerRequestBody")
                .mockReturnValue(validationResult);

            const mockCustomer = {id: "cus_123", email: "test@example.com"};

            jest.spyOn(stripeService["stripeManager"], "stripeClient")
                .mockReturnValue({
                    customers: {
                        retrieve: jest.fn().mockResolvedValue(mockCustomer)
                    }
                } as any);

            jest.spyOn(stripeService, "validate").mockReturnValue(mockCustomer as IStripeEntity);

            const result: IStripeEntity = await stripeService.getStripeCustomer({});

            expect(result).toEqual(mockCustomer);
            expect(stripeService["stripeManager"].stripeClient).toHaveBeenCalledWith("acct_123");
            expect(stripeService["validate"]).toHaveBeenCalledWith(mockCustomer);
        });

        it("should throw ServerError if Stripe API fails", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetStripeCustomerRequestBody")
                .mockReturnValue(validationResult);

            jest.spyOn(stripeService["stripeManager"], "stripeClient")
                .mockReturnValue({
                    customers: {
                        retrieve: jest.fn().mockRejectedValue(new Error("Stripe API error"))
                    }
                } as any);

            await expect(stripeService.getStripeCustomer({}))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, "Failed to get stripe customer:  Stripe API error"));

            expect(stripeService["stripeManager"].stripeClient).toHaveBeenCalledWith("acct_123");
        });
    });

    describe("StripeServiceImpl - getProductPrices", (): void => {

        it("should throw ServerError if listAllPrices fails", async (): Promise<void> => {
            const mockValidated = {
                error: null,
                value: {
                    stripe_account: "acct_123",
                    product_id: "prod_456"
                }
            };
            jest.spyOn(PaymentDataValidator, "validateGetProductPricesRequestBody").mockReturnValue(mockValidated);
            jest.spyOn(stripeService as any, "listAllPrices").mockRejectedValue(new Error("Stripe error"));

            await expect(stripeService.getProductPrices({}))
                .rejects
                .toThrow("Failed to get stripe prices:  Stripe error");
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            const mockBody = {invalid: "data"};

            jest.spyOn(PaymentDataValidator, "validateGetProductPricesRequestBody").mockReturnValue({
                error: {message: "Missing required field: stripe_account"}
            } as any);

            await expect(stripeService.getProductPrices(mockBody)).rejects.toThrow(
                new ValidationError(ValidationError.INPUT, "Missing required field: stripe_account")
            );
        });


        it("should return formatted stripe prices", async (): Promise<void> => {
            const mockValidated = {
                error: null,
                value: {
                    stripe_account: "acct_123",
                    product_id: "prod_456"
                }
            };

            const mockPrices = [
                {
                    id: "price_monthly",
                    unit_amount: 1000,
                    recurring: {
                        interval: "month",
                        interval_count: 1
                    }
                },
                {
                    id: "price_yearly",
                    unit_amount: 24000,
                    recurring: {
                        interval: "year",
                        interval_count: 1
                    }
                },
                {
                    id: "price_skipped",
                    unit_amount: 5000,
                    recurring: null
                }
            ];

            jest.spyOn(PaymentDataValidator, "validateGetProductPricesRequestBody").mockReturnValue(mockValidated);
            jest.spyOn(stripeService as any, "listAllPrices").mockResolvedValue(mockPrices as any);
            jest.spyOn(NumberFormatter, "divideAndRoundToFixed").mockImplementation((amount: number, months: number): string =>
                (amount / months).toFixed(2)
            );

            const result: IStripeEntity[] = await stripeService.getProductPrices({});

            expect(result).toEqual([
                {
                    ...mockPrices[0],
                    unit_amount: 10,
                    internal_amount: "10.00"
                },
                {
                    ...mockPrices[1],
                    unit_amount: 240,
                    internal_amount: "20.00"
                },
                undefined
            ]);
        });

    })

    describe("StripeServiceImpl - getPrices", (): void => {
        const validationResult = {
            value: {stripe_account: "acct_123", licence_billing_cycle: "monthly"},
            error: undefined
        };

        it("should throw ValidationError if request body is invalid", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetPricesRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.getPrices({}))
                .rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));
        });

        it("should return filtered prices if retrieval is successful", async (): Promise<void> => {
            const mockPrices = [
                {id: "price_1", amount: 1000, currency: "usd", active: true},
                {id: "price_2", amount: 1500, currency: "usd", active: true}
            ];

            const body = {stripe_account: "acct_123", licence_billing_cycle: "monthly"};

            jest.spyOn(PaymentDataValidator, "validateGetPricesRequestBody")
                .mockReturnValue(validationResult);

            jest.spyOn(stripeService as any, "listAllPrices").mockResolvedValue(mockPrices);

            jest.spyOn(stripeService as any, "filterPrices").mockReturnValue([mockPrices[0]]);

            const result: IStripeEntity[] = await stripeService.getPrices(body);

            expect(result).toEqual([mockPrices[0]]);
            expect(stripeService["listAllPrices"]).toHaveBeenCalledWith("acct_123", undefined);
            expect(stripeService["filterPrices"]).toHaveBeenCalledWith(mockPrices, "monthly");
        });

        it("should throw ServerError if listAllPrices fails", async (): Promise<void> => {
            const body = {stripe_account: "acct_123", licence_billing_cycle: "monthly"};

            jest.spyOn(PaymentDataValidator, "validateGetPricesRequestBody")
                .mockReturnValue(validationResult);

            jest.spyOn(stripeService as any, "listAllPrices").mockRejectedValue(new Error("Stripe API error"));

            await expect(stripeService.getPrices(body))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, "Failed to get stripe prices:  Stripe API error"));

            expect(stripeService["listAllPrices"]).toHaveBeenCalledWith("acct_123", undefined);
        });
    });

    describe("StripeServiceImpl - getPrice", (): void => {
        const mockValidBody = {
            id: "price_id",
            stripe_account: "stripe_account_id"
        };
        const mockValidation = {error: null, value: mockValidBody};

        it("should throw ValidationError when input body is invalid", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetPriceRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.getPrice({}))
                .rejects
                .toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));
        });

        it("should retrieve the price successfully", async (): Promise<void> => {
            const mockPrice = {
                id: "price_id",
                unit_amount: 2000,
                currency: "usd",
                product: "product_id"
            };

            jest.spyOn(PaymentDataValidator, "validateGetPriceRequestBody").mockReturnValue(mockValidation);

            mockStripeClient.prices.retrieve.mockResolvedValue(mockPrice);

            jest.spyOn(stripeService, "validate").mockReturnValue(mockPrice);

            const result: IStripeEntity = await stripeService.getPrice(mockValidBody);

            expect(result).toEqual(mockPrice);
            expect(mockStripeClient.prices.retrieve).toHaveBeenCalledWith("price_id");
            expect(stripeService.validate).toHaveBeenCalledWith(mockPrice, "PRICE");
        });

        it("should throw ServerError when there is an error fetching price from Stripe", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateGetPriceRequestBody")
                .mockReturnValue(mockValidation);

            const mockError = new Error("Stripe error");
            mockStripeClient.prices.retrieve.mockRejectedValue(mockError);

            await expect(stripeService.getPrice(mockValidBody))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, `Failed to get stripe price:  ${mockError.message}`));
        });
    });

    describe("payAllOpenInvoices", (): void => {
        const stripeAccount = "acct_test";
        const customerId = "cus_test";

        beforeEach((): void => {
            jest.clearAllMocks();
        });

        it("should paginate through all open invoices and pay them", async (): Promise<void> => {
            const firstPageResponse = {
                data: [
                    {id: "inv_1"},
                    {id: "inv_2"}
                ],
                has_more: true
            };

            const secondPageResponse = {
                data: [
                    {id: "inv_3"}
                ],
                has_more: false
            };

            const listMock = jest.fn()
                .mockResolvedValueOnce(firstPageResponse)
                .mockResolvedValueOnce(secondPageResponse);

            const payMock = jest.fn().mockResolvedValue({});

            jest.spyOn(stripeService["stripeManager"], "stripeClient").mockReturnValue({
                invoices: {
                    list: listMock,
                    pay: payMock
                }
            } as any);

            await stripeService.payAllOpenInvoices(stripeAccount, customerId);

            expect(listMock).toHaveBeenCalledTimes(2);

            expect(payMock).toHaveBeenCalledTimes(3);
            expect(payMock).toHaveBeenCalledWith("inv_1");
            expect(payMock).toHaveBeenCalledWith("inv_2");
            expect(payMock).toHaveBeenCalledWith("inv_3");
        });

        it("should log error and continue if paying an invoice fails", async (): Promise<void> => {
            const response = {
                data: [
                    {id: "inv_1"}
                ],
                has_more: false
            };

            const listMock = jest.fn().mockResolvedValue(response);

            const payMock = jest.fn().mockRejectedValue(new Error("Payment failed"));

            jest.spyOn(stripeService["stripeManager"], "stripeClient").mockReturnValue({
                invoices: {
                    list: listMock,
                    pay: payMock
                }
            } as any);

            const loggerErrorSpy = jest.spyOn(logger, "error").mockImplementation((): void => {
            });

            await stripeService.payAllOpenInvoices(stripeAccount, customerId);

            expect(listMock).toHaveBeenCalledTimes(1);
            expect(payMock).toHaveBeenCalledTimes(1);
            expect(payMock).toHaveBeenCalledWith("inv_1");
            expect(loggerErrorSpy).toHaveBeenCalledWith("Failed to pay invoice inv_1: Payment failed");
        });
    });

    describe("StripeServiceImpl - addPaymentMethod", (): void => {
        const mockCompany = {stripe_customer_id: "customer_id"} as ICompany;

        const mockValidBody = {
            id: "company_id",
            return_url: "http://return-url.com",
            stripe_account: "stripe_account_id"
        };

        const mockValidation = {error: null, value: mockValidBody};

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            const mockInvalidBody = {id: "", return_url: ""};

            jest.spyOn(PaymentDataValidator, "validateCreatePaymentMethodRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.addPaymentMethod(mockInvalidBody))
                .rejects
                .toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));
        });

        it("should throw ServerError if company retrieval fails", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateCreatePaymentMethodRequestBody")
                .mockReturnValue(mockValidation);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockRejectedValue(new Error("Failed to retrieve company"))
            });

            await expect(stripeService.addPaymentMethod(mockValidBody))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to retrieve company"));
        });

        it("should throw ServerError if company does not have stripe_customer_id", async (): Promise<void> => {
            const mockCompany = {stripe_customer_id: null} as ICompany;

            jest.spyOn(PaymentDataValidator, "validateCreatePaymentMethodRequestBody")
                .mockReturnValue(mockValidation);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockResolvedValue(mockCompany)
            });

            await expect(stripeService.addPaymentMethod(mockValidBody))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Company company_id does not have a stripe customer id."));
        });

        it("should create a billing portal session and return the session URL", async (): Promise<void> => {
            const mockSession = {url: "http://test-portal-url.com"} as any;

            jest.spyOn(PaymentDataValidator, "validateCreatePaymentMethodRequestBody")
                .mockReturnValue(mockValidation);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockResolvedValue(mockCompany)
            });

            const result: string = await stripeService.addPaymentMethod(mockValidBody);

            expect(result).toBe(mockSession.url);
            expect(stripeService["stripeManager"].stripeClient("stripe_account_id").billingPortal.sessions.create)
                .toHaveBeenCalledWith({
                    customer: "customer_id",
                    flow_data: {type: "payment_method_update"},
                    return_url: "http://return-url.com"
                });
        });

        it("should throw ServerError if creating the billing portal session fails", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateCreatePaymentMethodRequestBody")
                .mockReturnValue(mockValidation);

            (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchById: jest.fn().mockResolvedValue(mockCompany)
            });

            jest.spyOn(stripeService["stripeManager"].stripeClient("stripe_account_id").billingPortal.sessions, "create")
                .mockRejectedValue(new Error("Stripe API error"));

            await expect(stripeService.addPaymentMethod(mockValidBody))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to create portal session:  Stripe API error"));
        });
    });

    describe("StripeServiceImpl - cancelStripeSubscription", (): void => {
        const body = {
            stripe_account: "acct_123",
            stripe_subscription_id: "sub_123"
        };

        const updateData = {
            id: "sub_123",
            cancel_at_period_end: true
        };

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            const body = {};

            jest.spyOn(PaymentDataValidator, "validateCancelSubscriptionRequestBody")
                .mockReturnValue(validationError);

            await expect(stripeService.cancelStripeSubscription(body))
                .rejects
                .toThrow(new ValidationError(ValidationError.INPUT, "Invalid request body"));
        });

        it("should successfully cancel a stripe subscription", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateCancelSubscriptionRequestBody")
                .mockReturnValue({
                    value: body,
                    error: undefined
                });

            mockStripeClient.subscriptions.update.mockResolvedValue(updateData);

            stripeService.validate = jest.fn().mockReturnValue(updateData);

            const result: IStripeEntity = await stripeService.cancelStripeSubscription(body);

            expect(result).toEqual(updateData);
            expect(mockStripeClient.subscriptions.update).toHaveBeenCalledWith("sub_123", {cancel_at_period_end: true});
            expect(stripeService.validate).toHaveBeenCalledWith(
                {id: "sub_123", cancel_at_period_end: true},
                StripeEntityValidationTypes.SUBSCRIPTION
            );
        });

        it("should throw ServerError if Stripe subscription update fails", async (): Promise<void> => {
            jest.spyOn(PaymentDataValidator, "validateCancelSubscriptionRequestBody")
                .mockReturnValue({
                    value: body,
                    error: undefined
                });

            mockStripeClient.subscriptions.update.mockRejectedValue(new Error("Stripe API error"));

            await expect(stripeService.cancelStripeSubscription(body))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to cancel stripe subscription:  Stripe API error"));
        });
    });
});
