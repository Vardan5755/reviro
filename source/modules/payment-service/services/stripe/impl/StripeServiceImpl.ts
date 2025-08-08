import { IById } from "@common/io/ICustomService";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import Review from "@config/db/models/Review";
import Subscription from "@config/db/models/Subscription";
import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { CompanyServiceImpl } from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { ICreatePayment } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { IntervalCount, ISubscription } from "@modules/payment-service/services/io/ISubscription";
import {
    ICreateSubscriptionParams,
    IPrice,
    IStripeEntity,
    LicenceBillingCycleMap,
    StripeEntityValidationTypes,
    TaxIdDatumType
} from "@modules/payment-service/services/stripe/io/IStripe";
import { StripeService } from "@modules/payment-service/services/stripe/StripeService";
import { NumberFormatter } from "@utils/formatter/number/NumberFormatter";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult, IPaginationParams } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { StripePaginationParams } from "@utils/pagination/stripe/io/IStripePagination";
import { StripePaginationUtils } from "@utils/pagination/stripe/StripePaginationUtils";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import cron from "node-cron";
import pino from "pino";
import { Op, Transaction } from "sequelize";
import { Sequelize } from "sequelize-typescript";
import { Stripe } from "stripe";
import { PaymentDataValidator } from "../validator/PaymentDataValidator";
import { SupportedCurrency } from "@common/io/enum/Currency";
import process from "node:process";
import Config from "@config/system-config/Config";
import { DateFormatter } from "@utils/date/DateFormatter";
import { IInvoice } from "@modules/payment-service/services/io/IInvoice";
import { ReviewConstants } from "@modules/review-service/services/io/ReviewConstants";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { SubscriptionServiceImpl } from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * Service class for managing stripeManager payment.
 */
export class StripeServiceImpl implements StripeService
{
    /**
     * Singleton instance of StripeService.
     * @private
     */
    private static instance: StripeService;

    /**
     * Private instance of StripeManager.
     * @private
     */
    private readonly stripeManager: StripeManager;

    /**
     * Private instance of Config.
     * @private
     */
    private readonly config: Config;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeService.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
        this.config = Config.getInstance();

        cron.schedule("0 0 1 * *", async (): Promise<void> =>
        {
            logger.info("Running monthly review charge process...");
            await this.processMonthlyInvoices();
            logger.info("Monthly review charge process completed.");
        });
    }

    /**
     * Gets the singleton instance of StripeService.
     *
     * @returns The singleton instance of StripeService.
     */
    public static getInstance(): StripeService
    {
        if (!StripeServiceImpl.instance)
        {
            StripeServiceImpl.instance = new StripeServiceImpl(Enforce);
        }

        return StripeServiceImpl.instance;
    }

    /**
     * Create multiple stripeManager customers.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripeManager customers.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeCustomers(body: ICreatePayment[]): Promise<void>
    {
        for (const payment of body)
        {
            try
            {
                await this.createStripeCustomer(payment);
            }
            catch (error)
            {
                throw error;
            }
        }
    }

    /**
     * Creates a new stripeManager customer.
     *
     * @param body - The request body containing payment data.
     * @param transaction - The transaction object for database operations (optional).
     * @param is_checkout_request - A flag to indicate if the request is a checkout request.
     * @returns The created stripeManager customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeCustomer(body: ICreatePayment, transaction?: Transaction, is_checkout_request: boolean = false): Promise<IStripeEntity>
    {
        const {
            company_id,
            name,
            first_name,
            last_name,
            email,
            phone,
            stripe_customer_id,
            billing,
            stripe_account
        } = body;

        if (stripe_customer_id)
        {
            return { id: stripe_customer_id };
        }

        let customer: Stripe.Customer;

        try
        {
            if (company_id)
            {
                const existingRecord: Partial<ICompany> = await CompanyServiceImpl.getInstance().fetchById({ id: company_id }, {
                    attributes: ["stripe_customer_id"],
                    transaction
                });

                if (existingRecord.stripe_customer_id)
                {
                    return { id: existingRecord.stripe_customer_id };
                }
            }

            const params: Stripe.CustomerCreateParams = {
                email: email,
                name: name,
                phone: phone,
                shipping: {
                    address: {
                        city: billing?.city || null,
                        country: billing?.country || null,
                        postal_code: billing?.postcode || null
                    },
                    name: `${first_name} ${last_name}`,
                    phone: phone
                }
            };

            if (billing?.vat_number)
            {
                params.tax_id_data = [
                    {
                        type: TaxIdDatumType.EU_VAT,
                        value: billing?.vat_number || ""
                    }
                ];
            }

            customer = await this.stripeManager.stripeClient(stripe_account).customers.create(params);

            if (!is_checkout_request)
            {
                await CompanyServiceImpl.getInstance().update({
                    id: company_id,
                    stripe_customer_id: customer.id
                }, { transaction });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create stripe customer:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(customer);
    }

    /**
     * Create a new plain stripeManager customer.
     *
     * @param body - The request body containing payment data.
     * @param transaction - The transaction object for database operations (optional).
     */
    public async createPlainStripeCustomer(body: Partial<ICreatePayment>, transaction?: Transaction): Promise<IStripeEntity>
    {
        const { stripe_account, email, name, phone, company_id, stripe_customer_id } = body;

        let customer: Stripe.Customer;

        if (stripe_customer_id)
        {
            return { id: stripe_customer_id };
        }

        try
        {
            if (company_id)
            {
                const existingRecord: Partial<ICompany> = await CompanyServiceImpl.getInstance().fetchById({ id: company_id }, {
                    attributes: ["stripe_customer_id"],
                    transaction
                });

                if (existingRecord.stripe_customer_id)
                {
                    return { id: existingRecord.stripe_customer_id };
                }
            }

            customer = await this.stripeManager.stripeClient(stripe_account).customers.create({
                email: email,
                name: name,
                phone: phone,
                metadata: { email }
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create stripe plain customer:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(customer);
    }

    /**
     * Creates or updates a subscription for a company, setting the quantity to the total number of locations.
     * Reuses your multiphase logic, but the subscription is now at company level.
     */
    public async createOrUpdateCompanySubscription(paymentData: ICreatePayment[], transaction?: Transaction): Promise<void>
    {
        for (const payment of paymentData)
        {
            try
            {
                const existingSubscriptionId: Partial<ICompany> = await CompanyServiceImpl.getInstance().fetchById(
                    { id: payment.company_id },
                    { attributes: ["stripe_subscription_id"], transaction },
                );

                if (existingSubscriptionId.stripe_subscription_id)
                {
                    logger.info(`Company ${payment.company_id} already has subscription ${existingSubscriptionId}, skipping creation.`);

                    return;
                }

                await this.createCompanySubscription(payment, transaction);
            }
            catch (error)
            {
                throw error;
            }
        }
    }

    /**
     * Increment the subscription quantity for a company.
     *
     * @param companyId - The company id.
     * @param locationDelta - The number of locations to increment the subscription quantity by.
     * @param locations - The locations to be added.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails.
     */
    public async adjustLocationsMidSubscription(companyId: string, locationDelta: number = 1, locations?: ILocation[]): Promise<void>
    {
        const company: Partial<ICompany> = await CompanyServiceImpl.getInstance().fetchById(
            { id: companyId },
            { include: [Location] }
        );

        const {
            company_id,
            name,
            stripe_subscription_id,
            stripe_account,
            stripe_customer_id,
            customer_id,
            subscription: existingSubscription,
            billing,
            locations: existingLocations
        } = company;

        const customer: Partial<ICustomer> = await CustomerServiceImpl.getInstance().fetchById({ id: company.customer_id });

        const { first_name, last_name, phone_number: phone, email } = customer;

        if (!stripe_subscription_id && existingLocations && existingLocations.length > 0)
        {
            throw new ValidationError(ValidationError.INPUT, `No active subscription found for company ${companyId}`);
        }

        if (!stripe_subscription_id && (!existingLocations || existingLocations.length === 0))
        {
            const validSubscription: ISubscription = existingSubscription || locations[0].subscription;

            const paymentData: ICreatePayment[] = [
                {
                    company_id,
                    customer_id,
                    stripe_customer_id,
                    stripe_account,
                    name,
                    first_name,
                    last_name,
                    phone,
                    email,
                    billing,
                    subscription: validSubscription,
                    periods: validSubscription.periods || [],
                    locations: locations.map((location: ILocation): Partial<ILocation> => ({ startup_box: location.startup_box })),
                    locationsCount: locations.length
                }
            ];

            await this.createOrUpdateCompanySubscription(paymentData);
            await SubscriptionServiceImpl.getInstance().create({
                customer_id,
                company_id,
                ...validSubscription
            });

            return;
        }

        const stripeClient = this.stripeManager.stripeClient(stripe_account);
        let subscription: Stripe.Subscription;

        try
        {
            subscription = await stripeClient.subscriptions.retrieve(stripe_subscription_id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to retrieve subscription: ${error.message}`);
        }

        const updatedItems = subscription.items.data.map((item) =>
        {
            const oldQty: number = item.quantity || 0;
            const newQty: number = oldQty + locationDelta;

            if (newQty < 1)
            {
                throw new ServerError(ServerError.INTERNAL, `Cannot reduce locations below 1. Current: ${oldQty}, Tried to subtract: ${-locationDelta}`);
            }

            return { id: item.id, quantity: newQty };
        });

        try
        {
            await stripeClient.subscriptions.update(stripe_subscription_id, {
                proration_behavior: "create_prorations",
                items: updatedItems
            });

            logger.info(`Subscription ${stripe_subscription_id} updated successfully. New quantity: ${updatedItems[0].quantity}`);

            await stripeClient.invoices.create({
                customer: stripe_customer_id,
                subscription: stripe_subscription_id,
                auto_advance: true,
                collection_method: "charge_automatically"
            });

            if (locationDelta > 0)
            {
                await this.chargeForStartupBox({
                    subscription: existingSubscription,
                    locations,
                    stripe_account
                }, stripe_customer_id);
            }

            logger.info(`Invoice created for additional locations on subscription ${stripe_subscription_id}.`);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update subscription: ${error.message}`);
        }
    }

    /**
     * Create stripeManager product.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripeManager product.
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
            location = await LocationServiceImpl.getInstance().fetchById({ id: validation.value.location_id });
            product = await this.stripeManager.stripeClient(validation.value.stripe_account).products.create({ name: location.location_id });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create stripe product:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(product, StripeEntityValidationTypes.PRODUCT);
    }

    /**
     * Get Stripe Customer.
     *
     * @param body - The request body containing customer id .
     * @returns The get stripeManager customer.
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
            customer = await this.stripeManager.stripeClient(validation.value.stripe_account).customers.retrieve(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe customer:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(customer);
    }

    /**
     * Get Prices from Stripe and filter based on license billing cycle.
     *
     * @param body - The request body containing license billing cycle.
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
            const setStripeDefaults: boolean = process.env.SET_STRIPE_DEFAULTS === "true";

            const productId: string =
                setStripeDefaults ?
                    (validation.value.product_id || this.config.stripeConfig.product_id) :
                    validation.value.product_id;

            prices = await this.listAllPrices(validation.value.stripe_account, productId);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe prices:  ${error.message}`);
        }

        return this.filterPrices(prices, validation.value.licence_billing_cycle);
    }

    /**
     * Get Prices from Stripe for a specific product
     *
     * @param body - The request body containing license billing cycle.
     * @returns The get prices.
     * @throws ValidationError if validation fails.
     * @throws ServerError if get prices fails.
     */
    public async getProductPrices(body: {}): Promise<IStripeEntity[]>
    {
        const validation: ValidationResult = PaymentDataValidator.validateGetProductPricesRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let prices: IPrice[];

        try
        {
            prices = await this.listAllPrices(validation.value.stripe_account, validation.value.product_id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe prices:  ${error.message}`);
        }

        return prices.map((price: IPrice): IPrice =>
        {
            const { recurring } = price;

            if (!recurring)
            {
                return;
            }

            const { interval, interval_count = 1 } = recurring;
            const totalMonths: number = interval === "year" ? interval_count * 12 : interval_count;

            price.unit_amount = price.unit_amount / 100;
            price.internal_amount = NumberFormatter.divideAndRoundToFixed(price.unit_amount, totalMonths, 2);

            return price;
        });
    }

    /**
     * Get a Price from Stripe.
     *
     * @param body - The request body containing price id.
     * @returns The get price.
     * @throws ValidationError if validation fails.
     * @throws ServerError if get price fails.
     */
    public async getPrice(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateGetPriceRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let price: Stripe.Price;

        try
        {
            price = await this.stripeManager.stripeClient(validation.value.stripe_account).prices.retrieve(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe price:  ${error.message}`);
        }

        return <IStripeEntity> this.validate(price, StripeEntityValidationTypes.PRICE);
    }

    /**
     * Creates a Stripe Customer Portal session URL for the given company
     * @param body - The request body
     * @returns {Promise<string>} - The URL to redirect the user to the Stripe Customer Portal
     * @param body
     */
    public async addPaymentMethod(body: {}): Promise<string>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreatePaymentMethodRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, stripe_account, return_url, portal_type } = validation.value;

        let company: ICompany;

        try
        {
            company = await CompanyServiceImpl.getInstance().fetchById({ id });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `${error.message}`);
        }

        if (!company.stripe_customer_id)
        {
            throw new ServerError(ServerError.INTERNAL, `Company ${id} does not have a stripe customer id.`);
        }

        try
        {
            const session: Stripe.BillingPortal.Session = await this.stripeManager.stripeClient(stripe_account).billingPortal.sessions.create({
                customer: company.stripe_customer_id,
                return_url,
                ...(portal_type?.trim() ? { flow_data: { type: portal_type } } : {})
            });

            return session.url;
        }
        catch (error)
        {
            const errMessage: string = `Failed to create portal session:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Fetch invoices.
     *
     * @param body - The request body containing customer id.
     * @param params - The request body containing pagination data.
     * @returns The fetch invoices.
     * @throws ServerError if invoice fetch fails.
     */
    public async fetchInvoices(body: Partial<IById>, params: StripePaginationParams): Promise<IPaginatedResult<IStripeEntity>>
    {
        try
        {
            const paginationParams: StripePaginationParams = StripePaginationUtils.prepareStripeFetchOptions(params);

            const options: Stripe.InvoiceListParams = { customer: body.stripe_customer_id };

            if (paginationParams.status)
            {
                options.status = paginationParams.status;
            }

            const paginatedResult: IPaginatedResult<Stripe.Invoice> = await StripePaginationUtils.paginate<Stripe.Invoice>(
                this.stripeManager.stripeClient(params.stripe_account).invoices.list.bind(this.stripeManager.stripeClient(params.stripe_account).invoices),
                paginationParams,
                options
            );

            if (params.should_filter)
            {
                paginatedResult.data = this.filterZeroDollarInvoices(paginatedResult.data);
                paginatedResult.pages.total_items = paginatedResult.data.length;
            }

            const finalInvoices: IInvoice[] = paginatedResult.data.map((invoice: Stripe.Invoice): IInvoice =>
            {
                const { amount_paid, amount_shipping, amount_remaining, amount_due, created } = invoice;

                return {
                    ...invoice,
                    created: DateFormatter.convertSecondsToMilliseconds(created),
                    amount_paid: NumberFormatter.divideAndRoundToFixed(amount_paid, 100, 2),
                    amount_shipping: NumberFormatter.divideAndRoundToFixed(amount_shipping, 100, 2),
                    amount_remaining: NumberFormatter.divideAndRoundToFixed(amount_remaining, 100, 2),
                    amount_due: NumberFormatter.divideAndRoundToFixed(amount_due, 100, 2)
                } as unknown as IInvoice;
            });

            return <IPaginatedResult<IStripeEntity>> this.validate({
                data: finalInvoices,
                pages: paginatedResult.pages
            }, StripeEntityValidationTypes.ALL_INVOICES);
        }
        catch (error)
        {
            logger.error(`Error during invoice fetching: ${error.message}`);
            throw error;
        }
    }

    /**
     * Cancel a subscription.
     *
     * @param body - The request body containing payment data.
     * @returns The cancel stripeManager subscription.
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
            subscription = await this.stripeManager.stripeClient(validation.value.stripe_account).subscriptions.update(validation.value.stripe_subscription_id,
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
     * Process monthly invoices.
     *
     * @returns The process monthly invoices.
     * @throws ServerError if process monthly invoices fails.
     */
    private async processChunk(company: ICompany, totalCharge: number): Promise<void>
    {
        if (totalCharge <= 0)
        {
            logger.info(`No charge for ${company.name}, skipping.`);

            return;
        }

        try
        {
            await this.stripeManager.stripeClient(company.stripe_account).invoiceItems.create({
                customer: company.stripe_customer_id,
                amount: totalCharge,
                currency: "eur",
                description: "Charges for reviews across locations for last month"
            });

            const invoice: Stripe.Invoice = await this.stripeManager.stripeClient(company.stripe_account).invoices.create({
                customer: company.customer_id,
                auto_advance: true
            });

            logger.info(`Invoice created for ${company.name}: ${invoice.id}`);
        }
        catch (error)
        {
            logger.error(`Failed to create invoice for ${company.name} with error: ${error.message}`);
        }
    }

    /**
     * Get charges for all companies.
     *
     * @returns The get charges for all companies.
     * @throws ServerError if get charges fails.
     */
    private async processMonthlyInvoices(): Promise<void>
    {
        const paginationParams: IPaginationParams = {
            page: 1,
            limit: 500,
            sortBy: "company_id",
            sortOrder: "ASC"
        };

        let hasMore: boolean = true;
        const startOfMonth: number = new Date(new Date().setDate(1)).getTime();
        const now: number = Date.now();

        while (hasMore)
        {
            try
            {
                const paginatedCompanies: IPaginatedResult<ICompany> = await PaginationUtils.paginate<Company, ICompany>(Company, paginationParams,
                    {
                        include: [
                            {
                                model: Location,
                                as: "locations",
                                required: true,
                                duplicating: false,
                                include: [
                                    {
                                        model: Review,
                                        as: "reviews",
                                        required: true,
                                        duplicating: false,
                                        attributes: [],
                                        where: {
                                            payable: true,
                                            source: ReviewConstants.REVIRO,
                                            created_at: {
                                                [Op.gte]: startOfMonth,
                                                [Op.lt]: now
                                            }
                                        }
                                    }
                                ],
                                attributes: [
                                    "location_id",
                                    [
                                        Sequelize.fn("COUNT", Sequelize.col("locations.reviews.review_id")),
                                        "reviewCount"
                                    ]
                                ]
                            },
                            {
                                model: Subscription,
                                as: "subscription",
                                required: true,
                                duplicating: false,
                                attributes: [
                                    "subscription_id",
                                    "social_contribution_fee"
                                ]
                            }
                        ],
                        attributes: [
                            "company_id",
                            "name",
                            "stripe_customer_id"
                        ],
                        group: [
                            "Company.company_id",
                            "subscription.subscription_id",
                            "locations.location_id"
                        ]
                    });

                for (const company of paginatedCompanies.data)
                {
                    const fee: number = NumberFormatter.extractNumericValue(company.subscription?.social_contribution_fee) || 2;

                    const totalCharge: number = company.locations.reduce((total: number, location: ILocation): number =>
                    {
                        const reviewCount: number = parseInt(location["reviewCount"] || 0, 10);

                        return total + (reviewCount * fee * 100);
                    }, 0);

                    try
                    {
                        await this.processChunk(company, totalCharge);
                    }
                    catch (error)
                    {
                        logger.error(`Failed to create invoice for ${company.name} with error: ${error.message}`);
                    }
                }

                hasMore = paginatedCompanies.pages.hasNext;
                paginationParams.page = paginatedCompanies.pages.next;
            }
            catch (error)
            {
                const errMessage: string = `Failed to process monthly invoices: ${error.message}`;
                logger.error(errMessage);
                hasMore = false;
                throw new ServerError(ServerError.INTERNAL, errMessage);
            }
        }
    }

    /**
     * Create subscription schedule.
     *
     * @param paymentData - The request body containing payment data.
     * @param transaction - The transaction object for database operations (optional).
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails
     */
    public async createCompanySubscription(paymentData: ICreatePayment, transaction?: Transaction): Promise<IStripeEntity>
    {
        const stripeCustomer: IStripeEntity = await this.createStripeCustomer(paymentData, transaction);

        const basePriceId: string = paymentData.subscription.price_id;
        const baseTotalPrice: number = paymentData.subscription.licence_fee;
        const licenceBillingCycle: string = paymentData.subscription.licence_billing_cycle;
        const baseDuration: number = IntervalCount[licenceBillingCycle];
        const trialDays: number = paymentData.subscription.trial_duration || 0;

        let totalDiscount: number = 0;

        for (const phase of paymentData.periods)
        {
            const phaseMonths: number = parseInt(phase.period);
            const phasePricePerMonth: number = phase.amount;
            const phaseTotalPrice: number = phasePricePerMonth * phaseMonths;
            const normalPriceForPhase: number = Math.round((baseTotalPrice / baseDuration) * phaseMonths * 100) / 100;

            if (normalPriceForPhase > phaseTotalPrice)
            {
                const discountForPhase: number = normalPriceForPhase - phaseTotalPrice;
                totalDiscount += discountForPhase;
            }
        }

        await this.chargeForStartupBox(paymentData, stripeCustomer.id);

        totalDiscount = Math.round(totalDiscount * 100) / 100;
        const totalAmount: number = Math.round((baseTotalPrice - totalDiscount) * 100) / 100;

        try
        {
            const subscription: Stripe.Subscription = await this.createSubscription({
                stripeCustomerId: stripeCustomer.id,
                priceId: basePriceId,
                totalAmount,
                durationInMonths: baseDuration,
                stripeAccount: paymentData.stripe_account,
                quantity: paymentData.locationsCount,
                trialDays,
                baseTotalPrice,
                totalDiscount
            });

            await CompanyServiceImpl.getInstance().update({
                id: paymentData.company_id,
                stripe_subscription_id: subscription.id
            }, { transaction });

            return <IStripeEntity> this.validate(subscription, StripeEntityValidationTypes.SUBSCRIPTION);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription: ${error.message}`);
        }
    }

    /**
     * Creates a Stripe subscription with a fixed price and discount applied.
     *
     * @param params - The request body containing payment data.
     * @private
     */
    private async createSubscription(params: ICreateSubscriptionParams): Promise<Stripe.Subscription>
    {
        const {
            stripeCustomerId,
            priceId,
            totalAmount,
            durationInMonths,
            stripeAccount,
            quantity,
            trialDays,
            totalDiscount,
            baseTotalPrice
        } = params;

        const subscriptionParams: Stripe.SubscriptionCreateParams = {
            customer: stripeCustomerId,
            items: [{ price: priceId, quantity }],
            payment_behavior: "default_incomplete",
            collection_method: "charge_automatically",
            metadata: {
                total_amount: NumberFormatter.roundToFixed(totalAmount, 2),
                duration: durationInMonths.toString(),
                unit_amount: NumberFormatter.roundToFixed(totalAmount / durationInMonths, 2)
            }
        };

        if (trialDays > 0)
        {
            subscriptionParams.trial_end = Math.floor(Date.now() / 1000) + trialDays * 24 * 60 * 60;
            subscriptionParams.metadata["trial_days"] = trialDays.toString();
            subscriptionParams.metadata["needs_trial_backcharge"] = "true";
        }

        if (totalAmount < baseTotalPrice)
        {
            const coupon: Stripe.Coupon = await this.createDiscountCoupon(stripeAccount, totalDiscount);
            subscriptionParams.discounts = [{ coupon: coupon.id }];
        }

        return await this.stripeManager.stripeClient(stripeAccount).subscriptions.create(subscriptionParams);
    }

    /**
     * Charges for the startup box.
     *
     * @param paymentData - The request body containing payment data.
     * @param stripe_customer_id - The stripe customer id.
     * @throws ServerError if charge creation fails.
     */
    private async chargeForStartupBox(paymentData: Partial<ICreatePayment>, stripe_customer_id: string): Promise<void>
    {
        const { stripe_account, subscription, locations } = paymentData;

        const startupBoxCount: number = locations.filter(loc => loc.startup_box).length;

        if (startupBoxCount > 0)
        {
            const startupBoxFee: number = Number(process.env.STARTUP_BOX_FEE) || Number(this.config.stripeConfig.startupBoxFee);

            const totalStartupBoxFee: number = startupBoxFee * startupBoxCount;

            try
            {
                await this.stripeManager.stripeClient(stripe_account).invoiceItems.create({
                    customer: stripe_customer_id,
                    amount: Math.round(totalStartupBoxFee * 100),
                    currency: subscription.currency || SupportedCurrency.EUR,
                    description: `Startup Box Fee (${startupBoxCount} location${startupBoxCount > 1 ? "s" : ""})`
                });

                await this.stripeManager.stripeClient(stripe_account).invoices.create({
                    customer: stripe_customer_id,
                    collection_method: "charge_automatically",
                    auto_advance: true
                });
            }
            catch (error)
            {
                throw new ServerError(ServerError.INTERNAL, `Failed to create startup box charge: ${error.message}`);
            }
        }
    }

    /**
     * Creates a discount coupon in Stripe.
     *
     * @param stripeAccount - The source of the client.
     * @param discountAmount - The amount to discount.
     * @private
     */
    private async createDiscountCoupon(stripeAccount: string, discountAmount: number): Promise<Stripe.Coupon>
    {
        return await this.stripeManager.stripeClient(stripeAccount).coupons.create({
            amount_off: Math.round(discountAmount * 100 * 100) / 100,
            currency: "EUR"
        });
    }

    /**
     * List all prices.
     *
     * @param stripe_account - The source of the client.
     *
     * @param product_id - The product id.
     * @returns The list of all prices.
     * @throws ValidationError if validation fails.
     * @throws ServerError if the price list fails.
     */
    private async listAllPrices(stripe_account: string, product_id: string): Promise<IPrice[]>
    {
        let prices: Stripe.Price[] = [];
        let hasMore: boolean = true;
        let startingAfter = null;

        while (hasMore)
        {
            const request_params: Stripe.PriceListParams = {
                limit: 100,
                active: true,
                expand: ["data.recurring"]
            };

            if (product_id)
            {
                request_params.product = product_id;
            }

            if (startingAfter)
            {
                request_params.starting_after = startingAfter;
            }

            const response: Stripe.ApiList<Stripe.Price> = await this.stripeManager.stripeClient(stripe_account).prices.list(request_params);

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
     * @param licenceBillingCycle - The request body containing license billing cycle.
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
            price.internal_amount = NumberFormatter.roundToFixed(price.unit_amount / intervalCount, 2);

            return totalMonths === intervalCount;
        });

        return this.validate(filteredPrices, StripeEntityValidationTypes.PRICES) as IPrice[];
    }

    /**
     * Filter zero-dollar invoices.
     *
     * @param invoices - The request body containing invoices.
     * @returns The filtered invoices.
     */
    private filterZeroDollarInvoices(invoices: Stripe.Invoice[]): Stripe.Invoice[]
    {
        return invoices.filter((invoice: Stripe.Invoice): boolean =>
        {
            const {
                amount_due,
                amount_paid,
                amount_remaining,
                amount_shipping
            } = invoice;

            return !(amount_due === 0 && amount_paid === 0 && amount_remaining === 0 && amount_shipping === 0);
        });
    }

    /**
     * Pay all open invoices for a customer.
     *
     * @param stripeAccount - The source of the client.
     * @param customerId - The customer id.
     * @throws ServerError if invoice payment fails.
     */
    public async payAllOpenInvoices(stripeAccount: string, customerId: string): Promise<void>
    {
        let invoices: Stripe.Invoice[] = [];
        let hasMore: boolean = true;
        let startingAfter = null;

        while (hasMore)
        {
            const request_params: Stripe.InvoiceListParams = {
                customer: customerId,
                status: "open",
                limit: 100
            };

            if (startingAfter)
            {
                request_params.starting_after = startingAfter;
            }

            const response: Stripe.ApiList<Stripe.Invoice> = await this.stripeManager.stripeClient(stripeAccount).invoices.list(request_params);

            invoices = invoices.concat(response.data);
            hasMore = response.has_more;

            if (response.data.length > 0)
            {
                startingAfter = response.data[response.data.length - 1].id;
            }
        }

        for (const invoice of invoices)
        {
            try
            {
                await this.stripeManager.stripeClient(stripeAccount).invoices.pay(invoice.id);
            }
            catch (error)
            {
                logger.error(`Failed to pay invoice ${invoice.id}: ${error.message}`);
            }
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
    public validate(model: {} | {}[], key: string = StripeEntityValidationTypes.CUSTOMER): IStripeEntity | IStripeEntity[] | IPaginatedResult<IStripeEntity>
    {
        const validationMethods: Partial<Record<StripeEntityValidationTypes, (data: {}) => ValidationResult>> = {
            [StripeEntityValidationTypes.CUSTOMER]: PaymentDataValidator.customerOutputValidate,
            [StripeEntityValidationTypes.SUBSCRIPTION]: PaymentDataValidator.subscriptionOutputValidate,
            [StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE]: PaymentDataValidator.subscriptionScheduleOutputValidate,
            [StripeEntityValidationTypes.CHARGE]: PaymentDataValidator.chargeCustomerOutputValidate,
            [StripeEntityValidationTypes.PRODUCT]: PaymentDataValidator.productOutputValidate,
            [StripeEntityValidationTypes.PRICE]: PaymentDataValidator.priceOutputValidate,
            [StripeEntityValidationTypes.PRICES]: PaymentDataValidator.priceListOutputValidate,
            [StripeEntityValidationTypes.ALL_INVOICES]: PaymentDataValidator.invoiceOutputArrayValidate,
            [StripeEntityValidationTypes.CHECKOUT_SESSION]: PaymentDataValidator.checkoutSessionOutputValidate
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
