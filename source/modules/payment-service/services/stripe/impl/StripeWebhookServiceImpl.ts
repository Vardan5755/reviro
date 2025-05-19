import Company from "@config/db/models/Company";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { StripeError } from "@errors/StripeError";
import { ValidationError } from "@errors/ValidationError";
import { CompanyServiceImpl } from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ICreatePayment } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { StripeEventTypes } from "@modules/payment-service/services/stripe/io/StripeEventTypes";
import { StripeWebhookService } from "@modules/payment-service/services/stripe/StripeWebhookService";
import { PaymentDataValidator } from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { SubscriptionServiceImpl } from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer, OnboardingStatuses } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import pino from "pino";
import { Stripe } from "stripe";
import { PaymentFlowType } from "@modules/payment-service/services/io/PaymentConstants";
import { Constants } from "@common/io/Constants";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { BillingServiceImpl } from "@modules/payment-service/services/billing/impl/BillingServiceImpl";
import { CustomerSignupServiceImpl } from "@modules/user-service/services/customer/impl/CustomerSignupServiceImpl";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import Billing from "@config/db/models/Billing";
import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import dotenv from "dotenv";

const logger: pino.Logger = createLogger(module);

dotenv.config();

export class StripeWebhookServiceImpl implements StripeWebhookService
{
    /**
     * Singleton instance of StripeWebhookService.
     * @private
     */
    private static instance: StripeWebhookService;

    /**
     * Private instance of StripeManager.
     * @private
     */
    private readonly stripeManager: StripeManager;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeWebhookService.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
    }

    /**
     * Gets the singleton instance of StripeWebhookService.
     *
     * @returns The singleton instance of StripeWebhookService.
     */
    public static getInstance(): StripeWebhookService
    {
        if (!StripeWebhookServiceImpl.instance)
        {
            StripeWebhookServiceImpl.instance = new StripeWebhookServiceImpl(Enforce);
        }

        return StripeWebhookServiceImpl.instance;
    }

    /**
     * Webhook.
     *
     * @param data - The request body containing webhook data.
     * @returns The void.
     * @throws ValidationError if validation fails.
     * @throws ServerError if webhook fails.
     */
    public async handleWebhook(data: {}): Promise<void>
    {
        const validation: ValidationResult = PaymentDataValidator.validateWebhookRequestBody(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let event: Stripe.Event;

        const stripeAccount: StripeAccounts = validation.value.stripe_account;

        const webhookSecret: string =
            stripeAccount === StripeAccounts.REVIRO ?
                process.env.STRIPE_WEBHOOK_SECRET_REVIRO :
                process.env.STRIPE_WEBHOOK_SECRET_SOCIAL_WAVE;

        try
        {
            event = await this.stripeManager.stripeClient(stripeAccount).webhooks.constructEventAsync(validation.value.body, validation.value.signature, webhookSecret);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to handle stripe webhook: ${error.type || ""}  ${error.message}`);
        }

        switch (event.type)
        {
            case StripeEventTypes.SUBSCRIPTION_UPDATED:
                await this.handleSubscriptionUpdated(event, stripeAccount);
                break;
            case StripeEventTypes.PAYMENT_METHOD_ATTACHED:
                await this.handlePaymentMethodAttached(event, stripeAccount);
                break;
            case StripeEventTypes.CHECKOUT_SESSION_COMPLETED:
                await this.handleCheckoutSessionCompleted(event, stripeAccount);
                break;
            default:
                logger.warn(`Unhandled event type ${event.type}`);
                break;
        }
    }

    /**
     * Handles the invoice created event.
     *
     * @param event - The event to handle.
     * @param stripe_account - The stripe account to use.
     * @returns The void.
     */
    private async handleSubscriptionUpdated(event: Stripe.Event, stripe_account: string): Promise<void>
    {
        logger.info(event, "Handling invoice created event");

        try
        {
            const stripeClient = this.stripeManager.stripeClient(stripe_account);
            const subscription = event.data.object as Stripe.Subscription;

            if (subscription.status !== "active" || subscription.metadata?.needs_trial_backcharge !== "true")
            {
                return;
            }

            const trialDays: number = parseInt(subscription.metadata.trial_days, 10) || 0;
            const unitAmount: number = parseInt(subscription.metadata.unit_amount, 10) || 0;
            const intervalCount: number = parseInt(subscription.metadata.interval_count, 10) || 1;

            const cycleDays: number = intervalCount * 30;
            const dailyRate: number = unitAmount / cycleDays;
            const trialCharge: number = Math.round(dailyRate * trialDays);

            if (trialCharge > 0 && subscription.customer)
            {
                const invoices: Stripe.ApiList<Stripe.Invoice> = await stripeClient.invoices.list({
                    customer: subscription.customer.toString(),
                    subscription: subscription.id,
                    status: "draft",
                    limit: 5
                });

                const firstInvoice = invoices.data.find(invoice => invoice.subscription === subscription.id);

                if (!firstInvoice)
                {
                    logger.warn(`No draft invoice found for subscription ${subscription.id}, skipping trial charge.`);

                    return;
                }

                await stripeClient.invoiceItems.create({
                    customer: subscription.customer.toString(),
                    amount: trialCharge,
                    currency: subscription.currency,
                    invoice: firstInvoice.id,
                    description: `Adjustment for ${trialDays} trial days`
                });

                await stripeClient.invoices.finalizeInvoice(firstInvoice.id);
            }

            await stripeClient.subscriptions.update(subscription.id, {
                metadata: {
                    ...subscription.metadata,
                    needs_trial_backcharge: "false"
                }
            });
        }
        catch (error)
        {
            const errMessage: string = `Failed to process trial charge with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Handles the payment method attached event.
     *
     * @param event - The event to handle.
     * @param stripe_account - The stripe account to use.
     * @returns The void.
     */
    private async handlePaymentMethodAttached(event: Stripe.Event, stripe_account: string): Promise<void>
    {
        logger.info(event, "Handling payment method attached event");

        const paymentMethod = event.data.object as Stripe.PaymentMethod;
        const customerId: string = typeof paymentMethod.customer === "string" ? paymentMethod.customer : paymentMethod.customer.id;

        const company: Partial<ICompany> = {
            stripe_customer_id: customerId,
            payment_method_id: paymentMethod.id
        };

        const paymentMethodType: string = paymentMethod.type;

        const last4: string | null = paymentMethod?.[paymentMethodType]?.last4;

        if (last4)
        {
            company.payment_method_last_4 = last4;
            company.payment_method_type = paymentMethodType;
        }

        if (!paymentMethod.customer)
        {
            const errMessage: string = `No customer found for payment method ${paymentMethod.id}`;
            logger.error(errMessage);
            throw new StripeError(StripeError.CUSTOMER_NOT_FOUND, errMessage);
        }

        try
        {
            await this.stripeManager.stripeClient(stripe_account).customers.update(paymentMethod.customer.toString(), {
                invoice_settings: { default_payment_method: paymentMethod.id }
            });

            const existingCompany: ICompany = await CompanyServiceImpl.getInstance().fetchByStripeId(
                { stripe_customer_id: customerId },
                {
                    attributes: [
                        "company_id",
                        "customer_id",
                        "stripe_customer_id"
                    ]
                },
                false
            );

            let customer_id: string;
            let company_id: string;

            if (existingCompany && existingCompany.stripe_customer_id)
            {
                customer_id = existingCompany.customer_id;
                company_id = existingCompany.company_id;
            }
            else
            {
                const customer: ICustomer = await CustomerServiceImpl.getInstance().fetchByEmail({ email: paymentMethod.billing_details.email }, false, { include: [Company] });
                customer_id = customer.customer_id;
                company_id = customer.companies[0].company_id;
            }

            company.customer_id = customer_id;
            company.company_id = company_id;

            const results = await Promise.allSettled([
                CustomerServiceImpl.getInstance().update({
                    id: customer_id,
                    onboarding_status: OnboardingStatuses.PAYMENT_METHOD_ATTACHED
                }),
                CompanyServiceImpl.getInstance().addPaymentMethod(company),
                StripeServiceImpl.getInstance().payAllOpenInvoices(stripe_account, customerId)
            ]);

            for (const result of results)
            {
                if (result.status === "rejected")
                {
                    logger.error(`Stripe Webhook: PaymentMethodAttached: Error in parallel task: ${result.reason}`);
                }
            }
        }
        catch (error)
        {
            const errMessage: string = `Failed to update company with payment method id: ${paymentMethod.id} with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Handles the checkout session completed event.
     *
     * @param event - The event to handle.
     * @param stripe_account - The stripe account to use.
     * @returns The void.
     */
    private async handleCheckoutSessionCompleted(event: Stripe.Event, stripe_account: string): Promise<void>
    {
        logger.info(event, "Handling checkout session completed");

        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === "subscription" && session.subscription)
        {
            const subscriptionId: string = typeof session.subscription === "string" ? session.subscription : session.subscription.id;

            if (!session.metadata?.create_payment)
            {
                const errMessage: string = `No payment metadata found for subscription ${subscriptionId}`;
                logger.error(errMessage);
                throw new StripeError(StripeError.METADATA_NOT_FOUND, errMessage);
            }

            try
            {
                const paymentDataRaw: string = session.metadata.create_payment;
                const flow: PaymentFlowType = session.metadata.flow as PaymentFlowType;
                const paymentData: Partial<ICreatePayment> = JSON.parse(paymentDataRaw);

                const customer: ICustomer = await CustomerServiceImpl.getInstance().fetchByEmail({ email: paymentData.email }, true, {
                    include: [
                        {
                            model: Company,
                            include: [Billing]
                        }
                    ]
                });
                paymentData.customer_id = customer.customer_id;
                paymentData.company_id = customer.companies[0].company_id;

                const stripeCustomerId: string = typeof session.customer === "string" ? session.customer : session.customer.id;

                const customerToUpdate: Partial<ICustomer> = {
                    id: paymentData.customer_id,
                    onboarding_status: OnboardingStatuses.PAYMENT_CREATED
                };

                const companyToUpdate: Partial<ICompany> = {
                    id: paymentData.company_id,
                    stripe_customer_id: stripeCustomerId,
                    stripe_subscription_id: subscriptionId
                };

                let billing: Partial<IBilling> = null;

                const isSignupFlow: boolean = flow === PaymentFlowType.SIGNUP;

                if (isSignupFlow)
                {
                    const stripeCustomer: Stripe.Customer = await this.stripeManager.stripeClient(stripe_account).customers.retrieve(stripeCustomerId) as Stripe.Customer;

                    const companyNameFromCustomField: string = session.custom_fields?.find(f => f.key === "company_name")?.text?.value;
                    const billingName: string = stripeCustomer.name || "";
                    const billingAddress: Stripe.Address = stripeCustomer.address;

                    billing = {
                        id: customer.companies[0].billing?.billing_id,
                        company_id: paymentData.company_id,
                        customer_id: paymentData.customer_id,
                        street: billingAddress.line1,
                        city: billingAddress.city,
                        country: billingAddress.country,
                        postcode: billingAddress.postal_code
                    };

                    companyToUpdate.name = companyNameFromCustomField || Constants.DEFAULTS.COMPANY_NAME;

                    customerToUpdate.first_name = billingName.split(" ")[0] || "";
                    customerToUpdate.last_name = billingName.split(" ")[1] || "";
                }

                const promises: Promise<any>[] = [
                    CustomerServiceImpl.getInstance().update(customerToUpdate),
                    CompanyServiceImpl.getInstance().update(companyToUpdate)
                ];

                if (!isSignupFlow)
                {
                    promises.push(SubscriptionServiceImpl.getInstance().create({
                        customer_id: paymentData.customer_id,
                        company_id: paymentData.company_id,
                        ...paymentData.subscription
                    }));
                }

                if (billing)
                {
                    promises.push(BillingServiceImpl.getInstance().update(billing));
                }

                await Promise.all(promises).catch(error =>
                {
                    const errMessage: string = `CheckoutSession: Error updating customer or company: ${error.message}`;
                    logger.error(errMessage);
                    throw new ServerError(ServerError.INTERNAL, errMessage);
                });

                if (isSignupFlow)
                {
                    await CustomerSignupServiceImpl.getInstance().publishCustomerSignedEvent({
                        ...customer,
                        first_name: customerToUpdate.first_name,
                        last_name: customerToUpdate.last_name
                    });
                }

                const eventName: SocketEvents = isSignupFlow ? SocketEvents.SIGNUP : SocketEvents.SELF_ONBOARDING;

                SocketManager.getInstance().broadcast(eventName, {
                    onboarding_status: OnboardingStatuses.PAYMENT_CREATED
                });
            }
            catch (err: any)
            {
                const errMessage: string = `Error finalizing subscription schedule: ${err.message}`;
                logger.error(errMessage);
                throw new ServerError(ServerError.INTERNAL, errMessage);
            }
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
