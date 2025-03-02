import { InstantiationError } from "@errors/InstantiationError";
import { StripeWebhookServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeWebhookServiceImpl";
import { StripeWebhookService } from "@modules/payment-service/services/stripe/StripeWebhookService";
import { StripeEventTypes } from "@modules/payment-service/services/stripe/io/StripeEventTypes";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { ValidationError } from "@errors/ValidationError";
import { ServerError } from "@errors/ServerError";
import { StripeError } from "@errors/StripeError";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import Company from "@config/db/models/Company";
import {
    SubscriptionServiceImpl
} from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { OnboardingStatuses } from "@modules/user-service/services/io/ICustomer";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";

jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl");

describe("StripeWebhookServiceImpl", (): void =>
{
    let service: StripeWebhookServiceImpl;

    beforeEach((): void =>
    {
        service = StripeWebhookServiceImpl.getInstance() as StripeWebhookServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: StripeWebhookService = StripeWebhookServiceImpl.getInstance();
            const instance2: StripeWebhookService = StripeWebhookServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): StripeWebhookServiceImpl => new StripeWebhookServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("handleCheckoutSessionCompleted", (): void =>
    {
        const mockEvent = {
            type: "checkout.session.completed",
            data: {
                object: {
                    mode: "subscription",
                    subscription: "sub_123",
                    customer: "cus_123",
                    metadata: {
                        create_payment: JSON.stringify({ email: "customer_email@example.com", subscription: { plan_id: "plan_123" } })
                    }
                }
            }
        };

        const mockCustomerService = {
            fetchByEmail: jest.fn(),
            update: jest.fn()
        };

        const mockCompanyService = {
            update: jest.fn()
        };

        const mockSubscriptionService = {
            create: jest.fn()
        };

        const mockSocketManager = {
            broadcast: jest.fn()
        };

        beforeEach((): void =>
        {
            jest.clearAllMocks();
            jest.spyOn(CustomerServiceImpl, "getInstance").mockReturnValue(mockCustomerService as any);
            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue(mockCompanyService as any);
            jest.spyOn(SubscriptionServiceImpl, "getInstance").mockReturnValue(mockSubscriptionService as any);
            jest.spyOn(SocketManager, "getInstance").mockReturnValue(mockSocketManager as any);
        });

        it("should successfully handle checkout session and update records", async (): Promise<void> =>
        {
            const mockCustomer = {
                customer_id: "cust_123",
                companies: [{ company_id: "comp_123" }]
            };

            mockCustomerService.fetchByEmail.mockResolvedValue(mockCustomer);
            mockCustomerService.update.mockResolvedValue({});
            mockCompanyService.update.mockResolvedValue({});
            mockSubscriptionService.create.mockResolvedValue({});

            await service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123");

            expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith(
                { email: "customer_email@example.com" },
                true,
                { include: [Company] }
            );

            expect(mockCustomerService.update).toHaveBeenCalledWith({
                id: "cust_123",
                onboarding_status: OnboardingStatuses.PAYMENT_CREATED
            });

            expect(mockCompanyService.update).toHaveBeenCalledWith({
                id: "comp_123",
                stripe_customer_id: expect.any(String),
                stripe_subscription_id: expect.any(String)
            });

            expect(mockSubscriptionService.create).toHaveBeenCalledWith({
                customer_id: "cust_123",
                company_id: "comp_123",
                plan_id: "plan_123"
            });

            expect(mockSocketManager.broadcast).toHaveBeenCalledWith(
                SocketEvents.SELF_ONBOARDING,
                { onboarding_status: OnboardingStatuses.PAYMENT_CREATED }
            );
        });

        it("should throw an error if fetching customer fails", async (): Promise<void> =>
        {
            mockCustomerService.fetchByEmail.mockRejectedValue(new Error("Database error"));

            await expect(service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow("Error finalizing subscription schedule: Database error");

            expect(mockCustomerService.fetchByEmail).toHaveBeenCalled();
        });

        it("should throw an error if updating customer fails", async (): Promise<void> =>
        {
            const mockCustomer = {
                customer_id: "cust_123",
                companies: [{ company_id: "comp_123" }]
            };

            mockCustomerService.fetchByEmail.mockResolvedValue(mockCustomer);
            mockCustomerService.update.mockRejectedValue(new Error("Update failed"));

            await expect(service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow("Error finalizing subscription schedule: Update failed");

            expect(mockCustomerService.fetchByEmail).toHaveBeenCalled();
            expect(mockCustomerService.update).toHaveBeenCalled();
        });

        it("should throw an error if subscription creation fails", async (): Promise<void> =>
        {
            const mockCustomer = {
                customer_id: "cust_123",
                companies: [{ company_id: "comp_123" }]
            };

            mockCustomerService.fetchByEmail.mockResolvedValue(mockCustomer);
            mockCustomerService.update.mockResolvedValue({});
            mockCompanyService.update.mockResolvedValue({});
            mockSubscriptionService.create.mockRejectedValue(new Error("Subscription creation failed"));

            await expect(service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow("Error finalizing subscription schedule: Subscription creation failed");

            expect(mockSubscriptionService.create).toHaveBeenCalled();
        });

        it("should throw StripeError if no payment metadata is found", async (): Promise<void> =>
        {
            mockEvent.data.object.metadata.create_payment = undefined;

            await expect(service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow(new StripeError(StripeError.METADATA_NOT_FOUND, "No payment metadata found for subscription sub_123"));
        });

        it("should handle error when CustomerService.fetchByEmail fails", async (): Promise<void> =>
        {
            mockCustomerService.fetchByEmail.mockRejectedValue(new Error("Customer fetch error"));

            await expect(service["handleCheckoutSessionCompleted"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow(StripeError);
        });
    });

    describe("handlePaymentMethodAttached", (): void =>
    {
        const mockEvent = {
            type: "payment_method.attached",
            data: {
                object: {
                    id: "pm_123",
                    customer: "cus_123",
                    type: "card",
                    card: {
                        last4: "1234"
                    },
                    billing_details: {
                        email: "customer_email@example.com"
                    }
                }
            }
        };

        const mockStripeClient = {
            customers: {
                update: jest.fn()
            }
        };

        const mockCompanyService = {
            fetchByStripeId: jest.fn(),
            addPaymentMethod: jest.fn()
        };

        beforeEach((): void =>
        {
            jest.clearAllMocks();
            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);
            jest.spyOn(CompanyServiceImpl, "getInstance").mockReturnValue(mockCompanyService as any);
        });

        it("should fetch customer by email and update company if no existing company found", async (): Promise<void> =>
        {
            mockCompanyService.fetchByStripeId.mockResolvedValue(null);

            const mockCustomer = {
                customer_id: "customer_123",
                companies: [{ company_id: "company_123" }]
            };
            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockResolvedValue(mockCustomer as any);

            mockStripeClient.customers.update.mockResolvedValue({});

            await service["handlePaymentMethodAttached"](mockEvent as any, "acct_123");

            expect(mockCompanyService.addPaymentMethod).toHaveBeenCalledWith({
                stripe_customer_id: "cus_123",
                payment_method_id: "pm_123",
                payment_method_last_4: "1234",
                payment_method_type: "card",
                customer_id: "customer_123",
                company_id: "company_123"
            });

            expect(CustomerServiceImpl.getInstance().fetchByEmail).toHaveBeenCalledWith({ email: "customer_email@example.com" }, false, { include: [Company] });
        });

        it("should handle payment method attached successfully", async (): Promise<void> =>
        {
            mockCompanyService.fetchByStripeId.mockResolvedValue({ stripe_customer_id: "cus_123", customer_id: "customer_id", company_id: "company_id" });
            mockStripeClient.customers.update.mockResolvedValue({});

            await service["handlePaymentMethodAttached"](mockEvent as any, "acct_123");

            expect(mockStripeClient.customers.update).toHaveBeenCalledWith("cus_123", {
                invoice_settings: { default_payment_method: "pm_123" }
            });

            expect(mockCompanyService.addPaymentMethod).toHaveBeenCalledWith({
                stripe_customer_id: "cus_123",
                payment_method_id: "pm_123",
                payment_method_last_4: "1234",
                payment_method_type: "card",
                customer_id: "customer_id",
                company_id: "company_id"
            });
        });

        it("should throw StripeError if no customer is found for the payment method", async (): Promise<void> =>
        {
            mockStripeClient.customers.update.mockRejectedValue(new Error("Stripe error"));

            await expect(service["handlePaymentMethodAttached"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow(new StripeError(StripeError.CUSTOMER_NOT_FOUND, "Failed to update company with payment method id: pm_123 with error: Stripe error"));
        });

        it("should throw StripeError if customer not found for payment method", async (): Promise<void> =>
        {
            mockEvent.data.object.customer = null;

            await expect(service["handlePaymentMethodAttached"](mockEvent as any, "acct_123"))
                .rejects
                .toThrow(new StripeError(StripeError.CUSTOMER_NOT_FOUND, "No customer found for payment method pm_123"));
        });
    });

    describe("handleSubscriptionUpdated", (): void =>
    {
        const mockEvent = { type: "subscription.updated", data: { object: {} } };
        const mockStripeClient = {
            invoices: {
                list: jest.fn(),
                create: jest.fn(),
                finalizeInvoice: jest.fn()
            },
            invoiceItems:{
                create: jest.fn()
            },
            subscriptions: {
                update: jest.fn()
            }
        };

        const stripeAccount = "acct_123";
        const subscriptionData = {
            status: "active",
            metadata: { needs_trial_backcharge: "true", trial_days: "5", unit_amount: "100", interval_count: "1" },
            customer: "cus_123",
            currency: "usd",
            id: "sub_123"
        };

        beforeEach((): void =>
        {
            jest.clearAllMocks();
        });

        it("should skip trial charge if no draft invoice is found", async (): Promise<void> =>
        {
            mockStripeClient.invoices.list.mockResolvedValue({ data: [] });

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            mockEvent.data.object = subscriptionData;

            await service["handleSubscriptionUpdated"](mockEvent as any, stripeAccount);

            expect(mockStripeClient.invoices.create).not.toHaveBeenCalled();
            expect(mockStripeClient.invoices.finalizeInvoice).not.toHaveBeenCalled();
            expect(mockStripeClient.subscriptions.update).not.toHaveBeenCalled();
        });

        it("should skip trial charge if subscription is not eligible", async (): Promise<void> =>
        {
            const invalidSubscriptionData = {
                ...subscriptionData,
                metadata: { needs_trial_backcharge: "false" }
            };

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            mockEvent.data.object = invalidSubscriptionData;

            await service["handleSubscriptionUpdated"](mockEvent as any, stripeAccount);

            expect(mockStripeClient.invoices.create).not.toHaveBeenCalled();
            expect(mockStripeClient.invoices.finalizeInvoice).not.toHaveBeenCalled();
            expect(mockStripeClient.subscriptions.update).not.toHaveBeenCalled();
        });

        it("should throw an error if an exception occurs during processing", async (): Promise<void> =>
        {
            mockStripeClient.invoices.list.mockRejectedValue(new Error("Stripe error"));

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            mockEvent.data.object = subscriptionData;

            await expect(service["handleSubscriptionUpdated"](mockEvent as any, stripeAccount))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to process trial charge with error: Stripe error"));
        });

        it("should apply trial charge when draft invoice is found", async (): Promise<void> =>
        {
            const validSubscriptionData = {
                ...subscriptionData,
                metadata: { needs_trial_backcharge: "true", trial_days: "5", unit_amount: "100", interval_count: "1" }
            };

            const mockInvoice = { id: "invoice_123", subscription: "sub_123" };
            mockStripeClient.invoices.list.mockResolvedValue({ data: [mockInvoice] });

            mockStripeClient.invoiceItems.create.mockResolvedValue({});
            mockStripeClient.invoices.finalizeInvoice.mockResolvedValue({});
            mockStripeClient.subscriptions.update.mockResolvedValue({});

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            mockEvent.data.object = validSubscriptionData;

            await service["handleSubscriptionUpdated"](mockEvent as any, stripeAccount);

            expect(mockStripeClient.invoiceItems.create).toHaveBeenCalledWith({
                customer: validSubscriptionData.customer,
                amount: 17,
                currency: validSubscriptionData.currency,
                invoice: mockInvoice.id,
                description: "Adjustment for 5 trial days"
            });

            expect(mockStripeClient.invoices.finalizeInvoice).toHaveBeenCalledWith(mockInvoice.id);

            expect(mockStripeClient.subscriptions.update).toHaveBeenCalledWith(validSubscriptionData.id, {
                metadata: {
                    ...validSubscriptionData.metadata,
                    needs_trial_backcharge: "false"
                }
            });
        });
    });

    describe("handleWebhook", (): void =>
    {
        const mockData = {
            stripe_account: "acct_123",
            body: "test-body",
            signature: "test-signature"
        };

        const mockStripeClient = {
            webhooks: {
                constructEventAsync: jest.fn()
            }
        };

        beforeEach((): void =>
        {
            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);
            PaymentDataValidator.validateWebhookRequestBody = jest.fn().mockReturnValue({ error: null, value: mockData });
        });

        it("should process subscription updated event", async (): Promise<void> =>
        {
            const mockEvent = { type: StripeEventTypes.SUBSCRIPTION_UPDATED };

            PaymentDataValidator.validateWebhookRequestBody = jest.fn().mockReturnValue({ error: null, value: mockData });

            const mockStripeClient = {
                webhooks: {
                    constructEventAsync: jest.fn().mockResolvedValue(mockEvent)
                }
            };

            jest.spyOn(service["stripeManager"], "stripeClient").mockReturnValue(mockStripeClient as any);

            service["handleSubscriptionUpdated"] = jest.fn();

            await service.handleWebhook(mockData);

            expect(service["handleSubscriptionUpdated"]).toHaveBeenCalledWith(mockEvent, mockData.stripe_account);
        });

        it("should throw ValidationError when data is invalid", async (): Promise<void> =>
        {
            PaymentDataValidator.validateWebhookRequestBody = jest.fn().mockReturnValue({
                error: { message: "Invalid body" },
                value: mockData
            });

            await expect(service.handleWebhook(mockData)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError when stripeClient fails", async (): Promise<void> =>
        {
            PaymentDataValidator.validateWebhookRequestBody = jest.fn().mockReturnValue({ error: null, value: mockData });

            const mockStripeClient = {
                webhooks: {
                    constructEventAsync: jest.fn().mockRejectedValue(new Error("Stripe webhook error"))
                }
            };

            jest.spyOn(service["stripeManager"], "stripeClient",).mockReturnValue(mockStripeClient as any);

            await expect(service.handleWebhook(mockData)).rejects.toThrow(ServerError);
        });

        it("should process PAYMENT_METHOD_ATTACHED event", async (): Promise<void> =>
        {
            const mockEvent = { type: StripeEventTypes.PAYMENT_METHOD_ATTACHED };
            mockStripeClient.webhooks.constructEventAsync.mockResolvedValue(mockEvent);

            service["handlePaymentMethodAttached"] = jest.fn();

            await service.handleWebhook(mockData);

            expect(service["handlePaymentMethodAttached"]).toHaveBeenCalledWith(mockEvent, mockData.stripe_account);
        });

        it("should process CHECKOUT_SESSION_COMPLETED event", async (): Promise<void> =>
        {
            const mockEvent = { type: StripeEventTypes.CHECKOUT_SESSION_COMPLETED };
            mockStripeClient.webhooks.constructEventAsync.mockResolvedValue(mockEvent);

            service["handleCheckoutSessionCompleted"] = jest.fn();

            await service.handleWebhook(mockData);

            expect(service["handleCheckoutSessionCompleted"]).toHaveBeenCalledWith(mockEvent, mockData.stripe_account);
        });
    });
});
