import { ValidationError } from "../../../errors/ValidationError";
import { PaymentDataValidator } from "./validator/PaymentDataValidator";
import { ValidationResult } from "joi";

import dotenv from "dotenv";
import { StripeManager } from "../../../config/stripe/StripeManager";
import { ServerError } from "../../../errors/ServerError";
import { LocationManagementService } from "../../location-management-service/services/LocationManagementService";
import { ILocation } from "../../location-management-service/services/io/ILocation";
import Stripe from "stripe";
import { CustomerManagementService } from "../../customer-management-service/services/CustomerManagementService";
import { IStripeEntity, StripeEntityValidationTypes } from "./io/IStripe";

dotenv.config();

/**
 * Service class for managing payments.
 */
export class PaymentManagementService
{
    private static instance: PaymentManagementService;

    private stripeManager: StripeManager;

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
            throw new Error("Error: Instantiation failed: Use PaymentManagementService.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
    }

    /**
     * Gets the singleton instance of PaymentManagementService.
     *
     * @returns The singleton instance of PaymentManagementService.
     */
    public static getInstance(): PaymentManagementService
    {
        if (!PaymentManagementService.instance)
        {
            PaymentManagementService.instance = new PaymentManagementService(Enforce);
        }

        return PaymentManagementService.instance;
    }

    /**
     * Creates a new stripe customer.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeCustomer(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Stripe.Customer;

        try
        {
            customer = await this.stripeManager.getStripeClient.customers.create({
                email: validation.value.email
            });

            await CustomerManagementService.getInstance().updateCustomer({
                id: validation.value.customer_id,
                stripe_id: customer.id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate OTP with error: ${error.message}`);
        }

        return this.validateOutput(customer, StripeEntityValidationTypes.CUSTOMER);
    }

    /**
     * Creates a new subscription.
     *
     * @param body - The request body containing subscription data.
     * @returns The created stripe subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription creation fails.
     */
    public async createStripeSubscription(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Stripe.Subscription;
        // TODO: review later
        let product: IStripeEntity;

        try
        {
            product = await this.createStripeProduct({ location_id: validation.value.location_id });
            subscription = await this.stripeManager.getStripeClient.subscriptions.create({
                customer: validation.value.stripe_id,
                items: [
                    {
                        price_data: {
                            unit_amount: validation.value.amount,
                            currency: validation.value.currency,
                            recurring: {
                                interval: validation.value.recurring.interval,
                                interval_count: validation.value.recurring.interval_count
                            },
                            product: product.id
                        }
                    }
                ],
                expand: ["latest_invoice.payment_intent"]
            });

            await LocationManagementService.getInstance().updateLocation({
                id: validation.value.location_id,
                stripe_subscription_id: subscription.id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        }

        return this.validateOutput(subscription, StripeEntityValidationTypes.SUBSCRIPTION);
    }

    /**
     * Create stripe product.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe product.
     * @throws ValidationError if validation fails.
     * @throws ServerError if product creation fails.
     */
    public async createStripeProduct(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateStripeProductRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let product: Stripe.Product;
        let location: ILocation;

        try
        {
            location = await LocationManagementService.getInstance().getLocationById({ id: validation.value.location_id });
            product = await this.stripeManager.getStripeClient.products.create({
                name: location.location_id
                // id: location.location_id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create stripe product:  ${error.message}`);
        }

        return this.validateOutput(product, StripeEntityValidationTypes.PRODUCT);
    }

    /**
     * Create charge customer.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe charge customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if charge customers fails.
     */
    // public async chargeCustomer(body: {}): Promise<IStripeEntity>
    // {
    //     const validation: ValidationResult = PaymentDataValidator.validateChargeCustomerRequestBody(body);
    //
    //     if (validation.error)
    //     {
    //         throw new ValidationError(ValidationError.INPUT, validation.error.message);
    //     }
    //
    //     let chargeCustomer: Stripe.PaymentIntent;
    //
    //     try
    //     {
    //         chargeCustomer = await this.stripeManager.getStripeClient.paymentIntents.create({
    //             amount: validation.value.amount * 100,
    //             currency: validation.value.currency,
    //             customer: validation.value.stripe_id,
    //             payment_method: "pm_card_visa",
    //             off_session: true,
    //             confirm: true
    //         });
    //
    //         chargeCustomer.status = "requires_action";
    //
    //         // await this.stripeManager.getStripeClient.invoiceItems.create({
    //         //     customer: validation.value.stripe_id,
    //         //     amount: validation.value.amount * 100,
    //         //     currency: validation.value.currency,
    //         //     description: `Charge for service: ${validation.value.amount}`
    //         // });
    //     }
    //     catch (error)
    //     {
    //         throw new ServerError(ServerError.INTERNAL, `Failed to charge customer ${validation.value.stripe_id}:  ${error.message}`);
    //     }
    //
    //     return this.validateOutput(chargeCustomer, StripeEntityValidationTypes.CHARGE);
    // }

    /**
     * Create invoice and charge.
     *
     * @param body - The request body containing payment data.
     * @returns The created invoice and charge customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if invoice and charge creation fails.
     */
    public async invoice(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateChargeCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let invoice: Stripe.Invoice;

        try
        {
            invoice = await this.stripeManager.getStripeClient.invoices.create({
                customer: validation.value.stripe_id
            });

            await this.stripeManager.getStripeClient.invoiceItems.create({
                invoice: invoice.id,
                customer: validation.value.stripe_id,
                amount: validation.value.amount * 100,
                currency: validation.value.currency,
                description: `Charge for service: ${validation.value.amount}`
            });

            await this.stripeManager.getStripeClient.invoices.finalizeInvoice(invoice.id);

            await this.stripeManager.getStripeClient.invoices.pay(invoice.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to charge customer ${validation.value.stripe_id}:  ${error.message}`);
        }

        return this.validateOutput(invoice, StripeEntityValidationTypes.CHARGE);
    }

    /**
     * Get Stripe Customer.
     *
     * @param body - The request body containing customer id .
     * @returns The get stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer get fails.
     */
    public async getStripeCustomer(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateGetStripeCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        // TODO revisit later
        let customer: Stripe.Customer | Stripe.DeletedCustomer;

        try
        {
            customer = await this.stripeManager.getStripeClient.customers.retrieve(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe customer:  ${error.message}`);
        }

        return this.validateOutput(customer, StripeEntityValidationTypes.CUSTOMER);
    }

    /**
     * Cancel a subscription.
     *
     * @param body - The request body containing payment data.
     * @returns The cancel stripe subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription cancel fails.
     */
    public async cancelStripeSubscription(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCancelSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Stripe.Subscription;

        try
        {
            subscription = await this.stripeManager.getStripeClient.subscriptions.update(validation.value.stripe_subscription_id,
                {
                    "cancel_at_period_end": true
                }
            );
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to cancel stripe subscription:  ${error.message}`);
        }

        return this.validateOutput(subscription, StripeEntityValidationTypes.SUBSCRIPTION);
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
            event = await this.stripeManager.getStripeClient.webhooks.constructEventAsync(validation.value.body, validation.value.signature, process.env.WEBHOOK_SECRET);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe webhook: ${error.type || ""}  ${error.message}`);
        }

        switch (event.type)
        {
            case "invoice.payment_succeeded":
                console.log("invoice.payment_succeeded");
                break;
            case "invoice.payment_failed":
                console.log("invoice.payment_failed");
                break;
            default:
                console.log(`Unhandled event type: ${event.type}`);
        }
    }

    /**
     * Validates the output model based on the provided key and returns the validated model or throws an error if validation fails.
     *
     * @param {string} key - The key representing the validation function to call.
     * @param {{}} model - The model object to be validated.
     * @returns {Promise<>} - A promise that resolves to the validated model.
     * @throws {ValidationError} If output validation fails or an invalid key is provided.
     */
    private validateOutput(model: {}, key: string): IStripeEntity
    {
        const validationMethods: Record<StripeEntityValidationTypes, (data: {}) => ValidationResult> = {
            [StripeEntityValidationTypes.CUSTOMER]: PaymentDataValidator.customerOutputValidate,
            [StripeEntityValidationTypes.SUBSCRIPTION]: PaymentDataValidator.subscriptionOutputValidate,
            [StripeEntityValidationTypes.CHARGE]: PaymentDataValidator.chargeCustomerOutputValidate,
            [StripeEntityValidationTypes.PRODUCT]: PaymentDataValidator.productOutputValidate
        };

        let validation: ValidationResult = validationMethods[key](model);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, validation.error.message);
        }

        return validation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
