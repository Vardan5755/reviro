import { ValidationError } from "../../../../../errors/ValidationError";
import { PaymentDataValidator } from "../validator/PaymentDataValidator";
import { ValidationResult } from "joi";

import dotenv from "dotenv";
import { StripeManager } from "../../../../../config/stripe/StripeManager";
import { ServerError } from "../../../../../errors/ServerError";
import {
    ILocation
} from "../../../../location-management-service/services/io/ILocation";
import {
    ICreateSubscription,
    IStripeEntity,
    StripeEntityValidationTypes
} from "../../io/IStripe";
import {
    SubscriptionManagementServiceImpl
} from "../../subscription/impl/SubscriptionManagementServiceImpl";
import {
    ICompany
} from "../../../../company-management-service/services/io/ICompany";
import { IntervalCount, SubscriptionDuration } from "../../io/ISubscription";
import Customer from "../../../../../config/db/models/Customer";
import {
    CompanyManagementServiceImpl
} from "../../../../company-management-service/services/impl/CompanyManagementServiceImpl";
import {
    LocationManagementServiceImpl
} from "../../../../location-management-service/services/LocationManagementServiceImpl";
import { Stripe } from "stripe";
import { StripeManagementService } from "../StripeManagementService";
import { InstantiationError } from "../../../../../errors/InstantiationError";

dotenv.config();

/**
 * Service class for managing payments.
 */
export class StripeManagementServiceImpl implements StripeManagementService
{
    /**
     * Singleton instance of StripeManagementService.
     * @private
     */
    private static instance: StripeManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeManagementService.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
    }

    /**
     * Gets the singleton instance of StripeManagementService.
     *
     * @returns The singleton instance of StripeManagementService.
     */
    public static getInstance(): StripeManagementService
    {
        if (!StripeManagementServiceImpl.instance)
        {
            StripeManagementServiceImpl.instance = new StripeManagementServiceImpl(Enforce);
        }

        return StripeManagementServiceImpl.instance;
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
            customer = await this.stripeManager.stripeClient.customers.create({
                email: validation.value.email
            });

            await CompanyManagementServiceImpl.getInstance().update({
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

        try
        {
            return Promise.all([
                CompanyManagementServiceImpl.getInstance().fetchById({ id: validation.value.company_id }),
                this.createStripeProduct({ location_id: validation.value.location_id }),
                SubscriptionManagementServiceImpl.getInstance().fetchByLocationId({ location_id: validation.value.location_id })
            ]).then(async ([
                company,
                product,
                subscription
            ]): Promise<IStripeEntity> =>
            {
                const subscribe: IStripeEntity = await this.stripeSubscribe({
                    stripe_id: validation.value.stripe_id,
                    subscription,
                    company,
                    product
                });

                await LocationManagementServiceImpl.getInstance().update({
                    id: validation.value.location_id,
                    stripe_subscription_id: subscribe.id
                });

                return this.validateOutput(subscribe, StripeEntityValidationTypes.SUBSCRIPTION);
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        }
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
            location = await LocationManagementServiceImpl.getInstance().fetchById({ id: validation.value.location_id });
            product = await this.stripeManager.stripeClient.products.create({ name: location.location_id });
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
     * @returns The created charge customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if charge creation fails.
     */
    public async chargeCustomer(body: {}): Promise<IStripeEntity>
    {
        let companies: ICompany[];

        try
        {
            companies = await CompanyManagementServiceImpl.getInstance().fetchAll({ include: [{ model: Customer }] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get companies: ${error.message}`);
        }

        try
        {
            const invoices: IStripeEntity[] = await Promise.all(companies.map((company: ICompany) => this.createInvoice(company)));

            return this.validateOutput(invoices[0], StripeEntityValidationTypes.CHARGE);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create invoices: ${error.message}`);
        }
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
            customer = await this.stripeManager.stripeClient.customers.retrieve(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe customer:  ${error.message}`);
        }

        return this.validateOutput(customer, StripeEntityValidationTypes.CUSTOMER);
    }

    /**
     * Add Payment Method.
     *
     * @param body - The request body containing payment method data.
     * @returns The add card.
     * @throws ValidationError if validation fails.
     * @throws ServerError if add payment method fails.
     */
    public async addPaymentMethod(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreatePaymentMethodRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let paymentMethod: Stripe.PaymentMethod;

        try
        {
            paymentMethod = await this.stripeManager.stripeClient.paymentMethods.create({
                type: validation.value.card_data.payment_method,
                card: { token: validation.value.card_data.token }
            });

            await this.stripeManager.stripeClient.paymentMethods.attach(paymentMethod.id, { customer: validation.value.stripe_id });

            await CompanyManagementServiceImpl.getInstance().update({
                id: validation.value.company_id,
                payment_method_id: paymentMethod.id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create payment method:  ${error.message}`);
        }

        return this.validateOutput(paymentMethod, StripeEntityValidationTypes.CUSTOMER);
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
            subscription = await this.stripeManager.stripeClient.subscriptions.update(validation.value.stripe_subscription_id,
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
            event = await this.stripeManager.stripeClient.webhooks.constructEventAsync(validation.value.body, validation.value.signature, process.env.WEBHOOK_SECRET);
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
     * Create invoice.
     *
     * @param body - The request body containing payment data.
     * @returns The created invoice.
     * @throws ValidationError if validation fails.
     * @throws ServerError if invoice creation fails.
     */
    private async createInvoice(body: ICompany): Promise<IStripeEntity>
    {
        let invoice: Stripe.Invoice;

        try
        {
            invoice = await this.stripeManager.stripeClient.invoices.create({
                customer: body.customer.stripe_id,
                default_payment_method: body.payment_method_id,
                currency: "EUR"
            });
            // TODO: change amount description currency
            await this.stripeManager.stripeClient.invoiceItems.create({
                invoice: invoice.id,
                customer: body.customer.stripe_id,
                amount: 100,
                currency: "EUR",
                description: `Charge for service: 100 from company ${body.name}`
            });

            await this.stripeManager.stripeClient.invoices.finalizeInvoice(invoice.id);

            await this.stripeManager.stripeClient.invoices.pay(invoice.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create invoice ${body.customer.stripe_id}:  ${error.message}`);
        }

        return this.validateOutput(invoice, StripeEntityValidationTypes.CHARGE);
    }

    /**
     * Creates a stripe subscribe.
     *
     * @param subscriptionData - The request body containing subscription data.
     * @returns The created stripe subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription creation fails.
     */
    private async stripeSubscribe(subscriptionData: ICreateSubscription): Promise<IStripeEntity>
    {
        try
        {
            const subscription: Stripe.Subscription = await this.stripeManager.stripeClient.subscriptions.create({
                customer: subscriptionData.stripe_id,
                items: [
                    {
                        price_data: {
                            unit_amount: subscriptionData.subscription.licence_fee,
                            currency: "EUR",
                            recurring: {
                                interval: "month",
                                interval_count: IntervalCount[subscriptionData.subscription.licence_billing_cycle]
                            },
                            product: subscriptionData.product.id
                        }
                    }
                ],
                // TODO reformat dates:
                default_payment_method: subscriptionData.company.payment_method_id,
                billing_cycle_anchor: Math.floor(subscriptionData.subscription.billing_start_date / 1000),
                cancel_at: SubscriptionDuration[subscriptionData.subscription.duration] * 2593000 + Date.now(),
                trial_end: Math.floor(subscriptionData.subscription.trial_duration / 1000),
                expand: ["latest_invoice.payment_intent"]
            });

            return this.validateOutput(subscription, StripeEntityValidationTypes.SUBSCRIPTION);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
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
    public validateOutput(model: {}, key: string): IStripeEntity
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
