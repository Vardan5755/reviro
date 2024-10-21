import { ValidationError } from "../../../errors/ValidationError";
import { PaymentDataValidator } from "./validator/PaymentDataValidator";
import { ValidationResult } from "joi";

import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import dotenv from "dotenv";
import { StripeManager } from "../../../config/stripe/StripeManager";
import { ServerError } from "../../../errors/ServerError";
import { LocationManagementService } from "../../location-management-service/services/LocationManagementService";
import { ILocation } from "../../location-management-service/services/io/ILocation";
import Stripe from "stripe";
import { CustomerManagementService } from "../../customer-management-service/services/CustomerManagementService";

const logger: pino.Logger = createLogger(module);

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
    public async createStripeCustomer(body: {}): Promise<{}>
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

        return this.validateOutput(customer);
    }

    /**
     * Creates a new subscription.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeSubscription(body: {}): Promise<{}>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Stripe.Subscription;
        // TODO: review later
        let product;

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
                subscription_id: subscription.id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        }

        return this.validateOutput(subscription);
    }

    /**
     * Create stripe product.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeProduct(body: {}): Promise<{}>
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
                name: location.location_id,
                id: location.location_id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create stripe product:  ${error.message}`);
        }

        return this.validateOutput(product);
    }

    /**
     * Create charge customer.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async chargeCustomer(body: {}): Promise<{}>
    {
        const validation: ValidationResult = PaymentDataValidator.validateChargeCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let chargeCustomer: Stripe.PaymentIntent;

        try
        {
            chargeCustomer = await this.stripeManager.getStripeClient.paymentIntents.create({
                amount: validation.value.amount * 100,
                currency: validation.value.currency,
                customer: validation.value.stripe_id,
                payment_method: "pm_card_visa",
                off_session: true,
                confirm: true
            });

            await this.stripeManager.getStripeClient.invoiceItems.create({
                customer: validation.value.stripe_id,
                amount: validation.value.amount * 100,
                currency: validation.value.currency,
                description: `Charge for service: ${validation.value.amount}`
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to charge customer ${validation.value.stripe_id}:  ${error.message}`);
        }

        return this.validateOutput(chargeCustomer);
    }

    /**
     * Get Stripe Customer.
     *
     * @param body - The request body containing customer id .
     * @returns The created stripe customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async getStripeCustomer(body: {}): Promise<{}>
    {
        const validation: ValidationResult = PaymentDataValidator.validateGetStripeCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Stripe.Customer | Stripe.DeletedCustomer;

        try
        {
            customer = await this.stripeManager.getStripeClient.customers.retrieve(validation.value.stripe_id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe customer:  ${error.message}`);
        }

        return this.validateOutput(customer);
    }

    /**
     * Cancel a subscription.
     *
     * @param body - The request body containing payment data.
     * @returns The cancel stripe subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription cancel fails.
     */
    public async cancelStripeSubscription(body: {}): Promise<{}>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCancelSubscriptionRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let subscription: Stripe.Subscription;

        try
        {
            subscription = await this.stripeManager.getStripeClient.subscriptions.update(validation.value.subscription_id,
                {
                    "cancel_at_period_end": true
                }
            );
            logger.info(`Subscription created: ${subscription.id}`);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to cancel stripe subscription:  ${error.message}`);
        }

        return this.validateOutput(subscription);
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @param model - The model to validate.
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     */
    // FIXME: revisit this method after completing the doWithdrawal method
    // @ts-ignore
    private validateOutput(model: {}): {}
    {
        const validation: ValidationResult = PaymentDataValidator.outputValidate(model);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, validation.error.message);
        }

        return validation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
