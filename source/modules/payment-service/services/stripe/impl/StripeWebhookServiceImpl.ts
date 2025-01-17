import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import {
    StripeEventTypes
} from "@modules/payment-service/services/stripe/io/StripeEventTypes";
import {
    StripeWebhookService
} from "@modules/payment-service/services/stripe/StripeWebhookService";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import pino from "pino";
import { Stripe } from "stripe";

const logger: pino.Logger = createLogger(module);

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
     * Private constructor to enforce Singleton pattern.
     *
     *
     * @param enforce - Function to enforce Singleton pattern.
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

        try
        {
            event = await this.stripeManager.stripeClient(validation.value.source_of_client).webhooks.constructEventAsync(validation.value.body, validation.value.signature, process.env.STRIPE_WEBHOOK_SECRET);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe webhook: ${error.type || ""}  ${error.message}`);
        }

        switch (event.type)
        {
            case StripeEventTypes.INVOICE_CREATED:
                await this.handleInvoiceCreated(event, validation.value.source_of_client);
                break;
            case StripeEventTypes.PAYMENT_METHOD_ATTACHED:
                await this.handlePaymentMethodAttached(event);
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
     * @param source_of_client - The source of the client.
     * @returns The void.
     */
    private async handleInvoiceCreated(event: Stripe.Event, source_of_client: string): Promise<void>
    {
        logger.info(event, "Handling invoice created event");

        try
        {
            const invoice = event.data.object as Stripe.Invoice;
            const subscriptionId = invoice.subscription as string;
            const subscription: Stripe.Subscription = subscriptionId
                ? await this.stripeManager.stripeClient(source_of_client).subscriptions.retrieve(subscriptionId)
                : null;

            if (!subscription || subscription.metadata?.needs_trial_backcharge === "false")
            {
                return;
            }

            const trialDays: number = parseInt(subscription.metadata.trial_days, 10) || 0;
            const unitAmount: number = parseInt(subscription.metadata.unit_amount, 10) || 0;
            const intervalCount: number = parseInt(subscription.metadata.interval_count, 10) || 1;

            const cycleDays: number = intervalCount * 30;
            const dailyRate: number = unitAmount / cycleDays;
            const trialCharge: number = Math.round(dailyRate * trialDays);

            if (trialCharge > 0 && invoice.customer)
            {
                await this.stripeManager.stripeClient(source_of_client).invoiceItems.create({
                    customer: invoice.customer.toString(),
                    amount: trialCharge,
                    currency: invoice.currency,
                    invoice: invoice.id
                });
            }

            if (invoice.status === "draft")
            {
                await this.stripeManager.stripeClient(source_of_client).invoices.finalizeInvoice(invoice.id);
            }

            await this.stripeManager.stripeClient(source_of_client).subscriptions.update(subscription.id, {
                metadata: {
                    ...subscription.metadata,
                    needs_trial_backcharge: "false"
                }
            });
        }
        catch (error)
        {
            const errMessage: string = `Failed to update invoice with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Handles the payment method attached event.
     *
     * @param event - The event to handle.
     * @returns The void.
     */
    private async handlePaymentMethodAttached(event: Stripe.Event): Promise<void>
    {
        logger.info(event, "Handling payment method attached event");

        const paymentMethod = event.data.object as Stripe.PaymentMethod;
        const customerId = paymentMethod.customer as string;

        try
        {
            await CompanyServiceImpl.getInstance().addPaymentMethod({
                stripe_id: customerId,
                payment_method_id: paymentMethod.id
            });
        }
        catch (error)
        {
            const errMessage: string = `Failed to update company with payment method id: ${paymentMethod.id} with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
