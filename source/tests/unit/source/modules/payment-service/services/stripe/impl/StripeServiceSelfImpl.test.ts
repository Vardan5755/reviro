import {InstantiationError} from "@errors/InstantiationError";
import {StripeServiceSelfImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl";
import {StripeServiceSelf} from "@modules/payment-service/services/stripe/StripeServiceSelf";
import {ICreatePayment} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {IStripeEntity, StripeEntityValidationTypes} from "@modules/payment-service/services/stripe/io/IStripe";
import {ICustomer} from "@modules/user-service/services/io/ICustomer";
import {CustomerServiceImpl} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import Company from "@config/db/models/Company";
import {ServerError} from "@errors/ServerError";
import {StripeServiceImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {PaymentDataValidator} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {ValidationError} from "@errors/ValidationError";
import Stripe from "stripe";

jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl");

describe("StripeServiceSelfImpl", (): void => {
    let service: StripeServiceSelfImpl;

    beforeEach((): void => {
        service = StripeServiceSelfImpl.getInstance() as StripeServiceSelfImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: StripeServiceSelf = StripeServiceSelfImpl.getInstance();
            const instance2: StripeServiceSelf = StripeServiceSelfImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): StripeServiceSelfImpl => new StripeServiceSelfImpl((): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("createDiscountCoupon", (): void => {
        const mockStripeClient = {
            coupons: {
                create: jest.fn().mockResolvedValue({
                    id: "coupon_123",
                    amount_off: 1000,
                    currency: "EUR"
                })
            }
        };

        it("should create a discount coupon successfully", async (): Promise<void> => {
            const stripeAccount = "test_stripe_account";
            const discountAmount = 10;

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            const result = await service["createDiscountCoupon"](stripeAccount, discountAmount);

            expect(result.id).toBe("coupon_123");
            expect(result.amount_off).toBe(1000);
            expect(result.currency).toBe("EUR");
            expect(mockStripeClient.coupons.create).toHaveBeenCalledWith({
                amount_off: 1000,
                currency: "EUR"
            });
        });
    });

    describe("createStripeCheckoutSession", (): void => {
        const payment: ICreatePayment = {
            email: "test@example.com",
            stripe_account: "test_stripe_account",
            subscription: {
                licence_fee: 100, licence_billing_cycle: "monthly", trial_duration: 0,
                duration: 0,
                start_date: 0,
                price_id: "",
                currency: "",
                social_contribution_fee: ""
            },
            periods: [{period: "12", amount: 1200}],
            monthly_price_id: "monthly_price_123",
            one_off_price_id: "one_off_price_123"
        } as ICreatePayment;

        const mockStripeClient = {
            checkout: {
                sessions: {
                    create: jest.fn().mockResolvedValue({
                        id: "checkout_session_123",
                        client_secret: "client_secret_123"
                    })
                }
            }
        };

        const customerMock: ICustomer = {
            customer_id: "customer_123",
            companies: [{company_id: "company_123"}]
        } as ICustomer;

        it("should successfully create a checkout session", async (): Promise<void> => {
            const stripeCustomerMock: IStripeEntity = {id: "stripe_customer_123"};

            (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchByEmail: jest.fn().mockResolvedValue(customerMock)
            });

            (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
                createStripeCustomer: jest.fn().mockResolvedValue(stripeCustomerMock)
            });

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            await service.createStripeCheckoutSession(payment);

            expect(CustomerServiceImpl.getInstance().fetchByEmail).toHaveBeenCalledWith(
                {email: payment.email},
                false,
                {include: [Company]}
            );
            expect(StripeServiceImpl.getInstance().createStripeCustomer).toHaveBeenCalledWith(payment, undefined, true);
            expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalled();
        });

        it("should throw an error if customer fetching fails", async (): Promise<void> => {
            const payment: ICreatePayment = {
                email: "test@example.com",
                stripe_account: "test_stripe_account"
            } as ICreatePayment;
            const errorMessage = "Failed to fetch customer";

            (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchByEmail: jest.fn().mockRejectedValue(new Error(errorMessage))
            });

            await expect(service.createStripeCheckoutSession(payment))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, `Failed to fetch customer: ${errorMessage}`));
        });

        it("should throw an error if checkout session creation fails", async (): Promise<void> => {
            const stripeCustomerMock: IStripeEntity = {id: "stripe_customer_123"};

            (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchByEmail: jest.fn().mockResolvedValue(customerMock)
            });

            (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
                createStripeCustomer: jest.fn().mockResolvedValue(stripeCustomerMock)
            });

            const mockStripeClient = {
                checkout: {
                    sessions: {
                        create: jest.fn().mockRejectedValue(new Error("Stripe error"))
                    }
                }
            };

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            await expect(service.createStripeCheckoutSession(payment))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to create checkout session: Stripe error"));
        });

        it("should include trial period in session creation if trial_duration is greater than 0", async (): Promise<void> => {
            const paymentWithTrial: ICreatePayment = {
                email: "test@example.com",
                stripe_account: "test_stripe_account",
                subscription: {
                    licence_fee: 100,
                    licence_billing_cycle: "monthly",
                    trial_duration: 30,
                    duration: 0,
                    start_date: 0,
                    price_id: "",
                    currency: "",
                    social_contribution_fee: ""
                },
                periods: [{period: "12", amount: 1200}],
                monthly_price_id: "monthly_price_123",
                one_off_price_id: "one_off_price_123"
            } as ICreatePayment;

            const customerMock: ICustomer = {
                customer_id: "customer_123",
                companies: [{company_id: "company_123"}]
            } as ICustomer;

            const stripeCustomerMock: IStripeEntity = {id: "stripe_customer_123"};

            (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchByEmail: jest.fn().mockResolvedValue(customerMock)
            });

            (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
                createStripeCustomer: jest.fn().mockResolvedValue(stripeCustomerMock)
            });

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            await service.createStripeCheckoutSession(paymentWithTrial);

            expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    subscription_data: expect.objectContaining({
                        trial_end: expect.any(Number),
                        metadata: expect.objectContaining({
                            trial_days: "30",
                            needs_trial_backcharge: "true"
                        })
                    })
                })
            );
        });

        it("should apply discount coupon if totalAmount is less than baseTotalPrice", async (): Promise<void> => {
            const paymentWithDiscount: ICreatePayment = {
                email: "test@example.com",
                stripe_account: "test_stripe_account",
                subscription: {
                    licence_fee: 1800,
                    licence_billing_cycle: "monthly",
                    trial_duration: 0,
                    duration: 0,
                    start_date: 0,
                    price_id: "",
                    currency: "",
                    social_contribution_fee: ""
                },
                periods: [{period: "12", amount: 1620}],
                monthly_price_id: "monthly_price_123",
                one_off_price_id: "one_off_price_123"
            } as ICreatePayment;

            const customerMock: ICustomer = {
                customer_id: "customer_123",
                companies: [{company_id: "company_123"}]
            } as ICustomer;

            const stripeCustomerMock: IStripeEntity = {id: "stripe_customer_123"};

            const mockCoupon: Stripe.Coupon = {id: "discount_coupon_123"} as Stripe.Coupon;

            (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
                fetchByEmail: jest.fn().mockResolvedValue(customerMock)
            });

            (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
                createStripeCustomer: jest.fn().mockResolvedValue(stripeCustomerMock)
            });

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            jest.spyOn(service as any, "createDiscountCoupon").mockResolvedValue(mockCoupon);

            await service.createStripeCheckoutSession(paymentWithDiscount);

            expect(service["createDiscountCoupon"]).toHaveBeenCalledWith(paymentWithDiscount.stripe_account, expect.any(Number));

            expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    discounts: [{coupon: mockCoupon.id}]
                })
            );
        });
    });

    describe("validate", (): void => {
        const model = {customer_id: "customer_123"};
        const key = StripeEntityValidationTypes.CUSTOMER;

        it("should throw a ValidationError if validation fails", (): void => {
            const validationError = {
                error: {message: "Validation failed"},
                value: null
            };

            jest.spyOn(PaymentDataValidator, "customerOutputValidate").mockReturnValue(validationError as any);

            expect(() => service.validate(model, key))
                .toThrow(new ValidationError(ValidationError.OUTPUT, "Validation failed"));
        });
    });
});
