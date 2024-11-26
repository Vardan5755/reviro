import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyManagementServiceImpl
} from "@modules/company-management-service/services/company/impl/CompanyManagementServiceImpl";
import {
    ICompany
} from "@modules/company-management-service/services/io/ICompany";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import {
    LocationManagementServiceImpl
} from "@modules/location-management-service/services/location/impl/LocationManagementServiceImpl";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import { Stripe } from "stripe";
import {
    ICreateSubscription,
    IPrice,
    IStripeEntity,
    LicenceBillingCycleMap,
    StripeEntityValidationTypes
} from "../../io/IStripe";
import { ISubscription } from "../../io/ISubscription";
import { PaymentConstants } from "../../io/PaymentConstants";
import {
    SubscriptionManagementServiceImpl
} from "../../subscription/impl/SubscriptionManagementServiceImpl";
import { StripeManagementService } from "../StripeManagementService";
import { PaymentDataValidator } from "../validator/PaymentDataValidator";

dotenv.config();

/**
 * Service class for managing stripe payment.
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

        const { customerData, company, shipping } = validation.value;

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Stripe.Customer;

        try
        {
            customer = await this.stripeManager.stripeClient.customers.create({
                email: customerData.email,
                name: company.name,
                phone: customerData.phone_number,
                shipping: {
                    address: {
                        city: shipping.city,
                        country: shipping.country_code,
                        postal_code: shipping.postcode
                    },
                    name: `${customerData.first_name} ${customerData.last_name}`,
                    phone: customerData.phone_number
                }
            });

            await CompanyManagementServiceImpl.getInstance().update({
                id: validation.value.company_id,
                stripe_id: customer.id
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate OTP with error: ${error.message}`);
        }

        return <IStripeEntity> this.validate(customer);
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
                SubscriptionManagementServiceImpl.getInstance().fetchByLocationId({ location_id: validation.value.location_id })
            ]).then(async ([
                company,
                subscription
            ]: [
                ICompany,
                ISubscription
            ]): Promise<IStripeEntity> =>
            {
                const subscribe: IStripeEntity = await this.createSubscriptionSchedule({
                    subscription_body: validation.value,
                    subscription,
                    company
                });

                await LocationManagementServiceImpl.getInstance().update({
                    id: validation.value.location_id,
                    stripe_subscription_id: subscribe.id
                });

                return <IStripeEntity> this.validate(subscribe, StripeEntityValidationTypes.SUBSCRIPTION);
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

        return <IStripeEntity> this.validate(product, StripeEntityValidationTypes.PRODUCT);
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
            // TODO: implement fetchAll later
            // companies = await CompanyManagementServiceImpl.getInstance().fetchAll({ include: [{ model: Customer }] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get companies: ${error.message}`);
        }

        try
        {
            const invoices: IStripeEntity[] = await Promise.all(companies.map((company: ICompany) => this.createInvoice(company)));

            return <IStripeEntity> this.validate(invoices[0], StripeEntityValidationTypes.CHARGE);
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

        return <IStripeEntity> this.validate(customer);
    }

    /**
     * Get Prices from Stripe and filter based on licence billing cycle.
     *
     * @param body - The request body containing licence billing cycle.
     * @returns The get prices.
     * @throws ValidationError if validation fails.
     * @throws ServerError if get prices fails.
     */
    public async getPrices(body: {}): Promise<IStripeEntity[]>
    {
        const validation: ValidationResult = PaymentDataValidator.validateGetPricesRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let prices: IPrice[];

        try
        {
            prices = await this.listAllPrices();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe prices:  ${error.message}`);
        }

        return this.filterPrices(prices, validation.value.licence_billing_cycle);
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

        return <IStripeEntity> this.validate(paymentMethod);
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

        return <IStripeEntity> this.validate(subscription, StripeEntityValidationTypes.SUBSCRIPTION);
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
     * @param company - The request company containing payment data.
     * @returns The created invoice.
     * @throws ValidationError if validation fails.
     * @throws ServerError if invoice creation fails.
     */
    private async createInvoice(company: ICompany): Promise<IStripeEntity>
    {
        let invoice: Stripe.Invoice;

        try
        {
            invoice = await this.stripeManager.stripeClient.invoices.create({
                customer: company.stripe_id,
                default_payment_method: company.payment_method_id,
                currency: "EUR"
            });
            // TODO: change amount description currency
            await this.stripeManager.stripeClient.invoiceItems.create({
                invoice: invoice.id,
                customer: company.stripe_id,
                amount: 100,
                currency: "EUR",
                description: `Charge for service: 100 from company ${company.name}`
            });

            await this.stripeManager.stripeClient.invoices.finalizeInvoice(invoice.id);

            await this.stripeManager.stripeClient.invoices.pay(invoice.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create invoice ${company.stripe_id}:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(invoice, StripeEntityValidationTypes.CHARGE);
    }

    /**
     * Create subscription schedule.
     *
     * @param subscriptionData - The request body containing subscription data.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails
     */
    private async createSubscriptionSchedule(subscriptionData: ICreateSubscription): Promise<IStripeEntity>
    {
        try
        {
            const subscriptionSchedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient.subscriptionSchedules.create({
                customer: subscriptionData.company.stripe_id,
                start_date: PaymentConstants.SUB_SCHEDULE_START_DATE,
                end_behavior: PaymentConstants.SUB_SCHEDULE_END_BEHAVIOR,
                phases: subscriptionData.subscription_body.phases.map((phase: {
                    price_id: string;
                    iterations: number;
                }) => ({
                    items: [{ price: phase.price_id }],
                    iterations: phase.iterations
                    // TODO: handle trial logic later
                    // trial: phase.trial
                }))
            });

            return <IStripeEntity> this.validate(subscriptionSchedule, StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        }
    }

    /**
     * List all prices.
     *
     * @returns The list of all prices.
     * @throws ValidationError if validation fails.
     * @throws ServerError if price list fails.
     */
    private async listAllPrices(): Promise<IPrice[]>
    {
        let prices: Stripe.Price[] = [];
        let hasMore: boolean = true;
        let startingAfter = null;

        while (hasMore)
        {
            const request_params: Stripe.PriceListParams = {
                limit: 100,
                expand: ["data.recurring"]
            };

            if (startingAfter)
            {
                request_params.starting_after = startingAfter;
            }

            const response: Stripe.ApiList<Stripe.Price> = await this.stripeManager.stripeClient.prices.list(request_params);

            prices = prices.concat(response.data);
            hasMore = response.has_more;

            if (response.data.length > 0)
            {
                startingAfter = response.data[response.data.length - 1].id;
            }
        }

        return this.validate(prices, StripeEntityValidationTypes.PRICES) as IPrice[];
    }

    /**
     * Filter prices.
     *
     * @param prices - The request body containing prices.
     * @param licenceBillingCycle - The request body containing licence billing cycle.
     * @returns The filtered prices.
     * @throws ServerError if price filter fails.
     */
    private filterPrices(prices: IPrice[], licenceBillingCycle: string): IPrice[]
    {
        const intervalCount: number = LicenceBillingCycleMap[licenceBillingCycle];

        if (!intervalCount)
        {
            throw new ServerError(ServerError.INTERNAL, `Invalid billing cycle: ${licenceBillingCycle}`);
        }

        const filteredPrices: IPrice[] = prices.filter((price: IPrice): boolean =>
        {
            const { recurring } = price;

            if (!recurring)
            {
                return false;
            }

            const { interval, interval_count = 1 } = recurring;
            const totalMonths: number = interval === "year" ? interval_count * 12 : interval_count;

            price.unit_amount = price.unit_amount / 100;

            return totalMonths === intervalCount;
        });

        return this.validate(filteredPrices, StripeEntityValidationTypes.PRICES) as IPrice[];
    }

    /**
     * Validates the output model based on the provided key and returns the validated model or throws an error if validation fails.
     *
     * @param {string} key - The key representing the validation function to call.
     * @param {{}} model - The model object to be validated.
     * @returns {Promise<>} - A promise that resolves to the validated model.
     * @throws {ValidationError} If output validation fails or an invalid key is provided.
     */
    public validate(model: {} | {}[], key: string = StripeEntityValidationTypes.CUSTOMER): IStripeEntity | IStripeEntity[]
    {
        const validationMethods: Record<StripeEntityValidationTypes, (data: {}) => ValidationResult> = {
            [StripeEntityValidationTypes.CUSTOMER]: PaymentDataValidator.customerOutputValidate,
            [StripeEntityValidationTypes.SUBSCRIPTION]: PaymentDataValidator.subscriptionOutputValidate,
            [StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE]: PaymentDataValidator.subscriptionScheduleOutputValidate,
            [StripeEntityValidationTypes.CHARGE]: PaymentDataValidator.chargeCustomerOutputValidate,
            [StripeEntityValidationTypes.PRODUCT]: PaymentDataValidator.productOutputValidate,
            [StripeEntityValidationTypes.PRICE]: PaymentDataValidator.priceOutputValidate,
            [StripeEntityValidationTypes.PRICES]: PaymentDataValidator.priceListOutputValidate
        };

        const validation: ValidationResult = validationMethods[key](model);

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
