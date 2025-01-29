import { IById } from "@common/io/ICustomService";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import Review from "@config/db/models/Review";
import Subscription from "@config/db/models/Subscription";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    ICreatePayment
} from "@modules/notification-service/messaging/rabbit/io/IMessage";
import { IPeriod } from "@modules/payment-service/services/io/ISubscription";
import {
    ICheckoutSession,
    ICreateSubscriptionScheduleParams,
    IPhase,
    IPrice,
    IStripeEntity,
    LicenceBillingCycleMap,
    StripeEntityValidationTypes
} from "@modules/payment-service/services/stripe/io/IStripe";
import {
    StripeService
} from "@modules/payment-service/services/stripe/StripeService";
import {
    SubscriptionServiceImpl
} from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import {
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { NumberFormatter } from "@utils/formatter/number/NumberFormatter";
import { createLogger } from "@utils/logger/Log";
import {
    IPaginatedResult,
    PaginationParams
} from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import {
    StripePaginationParams
} from "@utils/pagination/stripe/io/IStripePagination";
import {
    StripePaginationUtils
} from "@utils/pagination/stripe/StripePaginationUtils";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import cron from "node-cron";
import pino from "pino";
import { Op } from "sequelize";
import { Sequelize } from "sequelize-typescript";
import { Stripe } from "stripe";
import { PaymentDataValidator } from "../validator/PaymentDataValidator";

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
     * Creates a new stripeManager customer.
     *
     * @param body - The request body containing payment data.
     * @returns The created stripeManager customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async createStripeCustomer(body: {}): Promise<IStripeEntity>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateCustomerRequestBody(body);

        const {
            company_id,
            name,
            first_name,
            last_name,
            email,
            phone,
            stripe_id,
            shipping,
            stripe_account
        } = validation.value;

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        if (stripe_id)
        {
            return { id: stripe_id };
        }

        let customer: Stripe.Customer;

        try
        {
            const existingRecord: Partial<ICompany> = await CompanyServiceImpl.getInstance().fetchById({ id: company_id }, { attributes: ["stripe_id"] });

            if (existingRecord.stripe_id)
            {
                return { id: existingRecord.stripe_id };
            }

            customer = await this.stripeManager.stripeClient(stripe_account).customers.create({
                email: email,
                name: name,
                phone: phone,
                shipping: {
                    address: {
                        city: shipping?.city || null,
                        country: shipping?.country || null,
                        postal_code: shipping?.postcode || null
                    },
                    name: `${first_name} ${last_name}`,
                    phone: phone
                }
            });

            await CompanyServiceImpl.getInstance().update({
                id: company_id,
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
     * @param paymentData - The request body containing payment data.
     * @returns The created stripeManager subscription.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription creation fails.
     */
    public async createCustomerSubscriptions(paymentData: ICreatePayment[]): Promise<void>
    {
        try
        {
            for (const payment of paymentData)
            {
                const existingRecord: Partial<ILocation> = await LocationServiceImpl.getInstance().fetchById({ id: payment.location_id }, { attributes: ["stripe_subscription_id"] });

                if (existingRecord.stripe_subscription_id)
                {
                    continue;
                }

                await this.createSubscription(payment);
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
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
            prices = await this.listAllPrices(validation.value.stripe_account);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get stripe prices:  ${error.message}`);
        }

        return this.filterPrices(prices, validation.value.licence_billing_cycle);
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

        const { id, return_url } = validation.value;

        let company: ICompany;

        try
        {
            company = await CompanyServiceImpl.getInstance().fetchById({ id });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `${error.message}`);
        }

        if (!company.stripe_id)
        {
            throw new ServerError(ServerError.INTERNAL, `Company ${id} does not have a stripe customer id.`);
        }

        try
        {
            const session: Stripe.BillingPortal.Session = await this.stripeManager.stripeClient(validation.value.stripe_account).billingPortal.sessions.create({
                customer: company.stripe_id,
                return_url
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

            const options: Stripe.InvoiceListParams = { customer: body.stripe_id };

            if (paginationParams.status)
            {
                options.status = paginationParams.status;
            }

            const paginatedResult: IPaginatedResult<Stripe.Invoice> = await StripePaginationUtils.paginate<Stripe.Invoice>(
                this.stripeManager.stripeClient(params.stripe_account).invoices.list.bind(this.stripeManager.stripeClient(params.stripe_account).invoices),
                paginationParams,
                options
            );

            return <IPaginatedResult<IStripeEntity>> this.validate(paginatedResult, StripeEntityValidationTypes.ALL_INVOICES);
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
     * Generate a Stripe Checkout session.
     *
     * @param payment - The request body containing payment data.
     * @returns The generated stripeManager checkout session.
     * @throws ValidationError if validation fails.
     * @throws ServerError if checkout session generation fails.
     */
    public async createStripeCheckoutSession(payment: ICreatePayment): Promise<ICheckoutSession>
    {
        try
        {
            const stripeCustomer: IStripeEntity = await this.createStripeCustomer(payment);

            const firstPhasePriceId: string = payment.periods?.[0]?.price_id || payment.subscription.price_id;

            const phasesMetadata: string = JSON.stringify({
                periods: payment.periods,
                subscription: payment.subscription,
                location_id: payment.location_id,
                stripe_account: payment.stripe_account
            });

            const checkoutSession: Stripe.Checkout.Session = await this.stripeManager.stripeClient(payment.stripe_account).checkout.sessions.create({
                mode: "subscription",
                customer: stripeCustomer.id,
                line_items: [
                    {
                        price: payment.one_off_price_id,
                        quantity: 1
                    },
                    {
                        price: firstPhasePriceId,
                        quantity: 1
                    }
                ],
                // TODO: Add success and cancel URLs
                success_url: "https://your-redirect-url.com/success?session_id={CHECKOUT_SESSION_ID}",
                cancel_url: "https://your-redirect-url.com/cancel",
                allow_promotion_codes: true,
                metadata: {
                    create_payment: phasesMetadata
                }
            });

            const checkout: ICheckoutSession = <ICheckoutSession> this.validate(checkoutSession, StripeEntityValidationTypes.CHECKOUT_SESSION);

            await SubscriptionServiceImpl.getInstance().create({
                customer_id: payment.customer_id,
                company_id: payment.company_id,
                location_id: payment.location_id,
                ...payment.subscription
            });

            return checkout;
        }
        catch (error)
        {
            const errMessage: string = `Failed to create checkout session:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Process monthly invoices.
     *
     * @returns The process monthly invoices.
     * @throws ServerError if process monthly invoices fails.
     */
    private async processChunk(company: ICompany, totalCharge: number): Promise<void>
    {
        if (totalCharge > 0)
        {
            logger.info(`No charge for ${company.name}, skipping.`);

            return;
        }

        try
        {
            await this.stripeManager.stripeClient(company.stripe_account).invoiceItems.create({
                customer: company.stripe_id,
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
        const paginationParams: PaginationParams = {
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
                                            created_at: {
                                                [Op.gte]: startOfMonth,
                                                [Op.lt]: now
                                            }
                                        }
                                    },
                                    {
                                        model: Subscription,
                                        required: true,
                                        duplicating: false,
                                        as: "subscription",
                                        attributes: ["social_contribution_fee"]
                                    }
                                ],
                                attributes: [
                                    "location_id",
                                    [
                                        Sequelize.fn("COUNT", Sequelize.col("locations.reviews.review_id")),
                                        "reviewCount"
                                    ]
                                ]
                            }
                        ],
                        attributes: [
                            "company_id",
                            "name",
                            "stripe_id"
                        ],
                        group: [
                            "Company.company_id",
                            "locations.location_id",
                            "locations->subscription.subscription_id"
                        ]
                    });

                for (const company of paginatedCompanies.data)
                {
                    const totalCharge: number = company.locations.reduce((total: number, location: ILocation): number =>
                    {
                        const reviewCount: number = parseInt(location["reviewCount"] || 0, 10);
                        const fee: number = NumberFormatter.extractNumericValue(location.subscription?.social_contribution_fee) || 0;

                        return total + reviewCount * fee * 100;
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
                const errMessage: string = `Failed to process monthly invoices:  ${error.message}`;
                logger.error(errMessage);
                hasMore = false;
                throw new ServerError(ServerError.INTERNAL, errMessage);
            }
        }
    }

    /**
     * Create a subscription schedule for an existing subscription.
     *
     * @param payment - The request body containing payment data.
     * @param subscriptionId - The subscription id.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails.
     */
    public async createScheduleForExistingSubscription(payment: Partial<ICreatePayment>, subscriptionId: string): Promise<IStripeEntity>
    {
        let phases: IPhase[] = payment.periods.map((period: IPeriod): IPhase => ({
            durationOfMonths: parseInt(period.period),
            priceId: period.price_id
        }));

        if (!phases || phases.length === 0)
        {
            phases = [
                {
                    durationOfMonths: payment.subscription.duration,
                    priceId: payment.subscription.price_id
                }
            ];
        }

        const sumOfProvidedPhases: number = phases.reduce((sum: number, phase: IPhase): number => sum + phase.durationOfMonths, 0);
        const remainder: number = payment.subscription.duration - sumOfProvidedPhases;

        // FIXME:
        //  If this error is thrown,
        //  the event will be re-queued and retried, which is not a good idea in case of wrong data.
        if (remainder < 0)
        {
            throw new Error("The sum of provided phases exceeds the total subscription duration.");
        }

        if (remainder > 0)
        {
            phases.push({
                durationOfMonths: remainder,
                priceId: payment.subscription.price_id
            });
        }

        const schedule: Partial<Stripe.SubscriptionSchedule> = await this.createSchedule({
            locationId: payment.location_id,
            startDate: payment.subscription.start_date,
            trialDurationDays: payment.subscription.trial_duration,
            stripeAccount: payment.stripe_account,
            subscriptionId,
            phases
        });

        SocketManager.getInstance().broadcast(SocketEvents.SELF_ONBOARDING, {
            onboarding_status: OnboardingStatuses.PAYMENT_CREATED
        });

        return <IStripeEntity> this.validate(schedule, StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE);
    }

    /**
     * Create subscription schedule.
     *
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails
     * @param payment - The request body containing payment data.
     */
    private async createSubscription(payment: ICreatePayment): Promise<IStripeEntity>
    {
        const stripeCustomer: IStripeEntity = await this.createStripeCustomer(payment);

        let phases: IPhase[] = payment.periods.map((period: IPeriod): IPhase => ({
            durationOfMonths: parseInt(period.period),
            priceId: period.price_id
        }));

        if (!phases || phases.length === 0)
        {
            phases = [
                {
                    durationOfMonths: payment.subscription.duration,
                    priceId: payment.subscription.price_id
                }
            ];
        }

        const sumOfProvidedPhases: number = phases.reduce((sum: number, phase: IPhase): number => sum + phase.durationOfMonths, 0);
        const remainder: number = payment.subscription.duration - sumOfProvidedPhases;

        // FIXME:
        //  If this error is thrown,
        //  the event will be re-queued and retried, which is not a good idea in case of wrong data.
        if (remainder < 0)
        {
            throw new Error("The sum of provided phases exceeds the total subscription duration.");
        }

        if (remainder > 0)
        {
            phases.push({
                durationOfMonths: remainder,
                priceId: payment.subscription.price_id
            });
        }

        try
        {
            const schedule: Partial<Stripe.SubscriptionSchedule> = await this.createSubscriptionSchedule({
                stripeCustomerId: stripeCustomer.id,
                locationId: payment.location_id,
                startDate: payment.subscription.start_date,
                trialDurationDays: payment.subscription.trial_duration,
                stripeAccount: payment.stripe_account,
                phases
            });

            return <IStripeEntity> this.validate(schedule, StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        }
    }

    /**
     * List all prices.
     *
     * @param stripe_account - The source of the client.
     *
     * @returns The list of all prices.
     * @throws ValidationError if validation fails.
     * @throws ServerError if the price list fails.
     */
    private async listAllPrices(stripe_account: string): Promise<IPrice[]>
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
            price["internal_amount"] = price.unit_amount / intervalCount;

            return totalMonths === intervalCount;
        });

        return this.validate(filteredPrices, StripeEntityValidationTypes.PRICES) as IPrice[];
    }

    /**
     * Create a subscription schedule for an existing subscription.
     *
     * @param params - The request body containing subscription schedule data.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails.
     */
    public async createSchedule(params: ICreateSubscriptionScheduleParams): Promise<Partial<Stripe.SubscriptionSchedule>>
    {
        const {
            locationId,
            startDate,
            trialDurationDays,
            phases,
            stripeAccount,
            subscriptionId: existingSubscriptionId
        } = params;

        const startDateSec: number = Math.floor(startDate / 1000);

        const phasesConfigs: Stripe.SubscriptionScheduleCreateParams.Phase[] = [];
        let currentPhaseStart: number = startDateSec;

        let trialPhaseData: {
            trial_days: number;
            unit_amount: number;
            interval_count: number;
        } | null = null;

        for (let i = 0; i < phases.length; i++)
        {
            const phase: IPhase = phases[i];

            const price: Stripe.Price = await this.stripeManager.stripeClient(stripeAccount).prices.retrieve(phase.priceId);

            if (!price.recurring || !price.unit_amount)
            {
                throw new Error(`Price ${phase.priceId} is not a recurring price or has no unit_amount.`);
            }

            const intervalCount: number = price.recurring.interval_count;
            const unitAmount: number = price.unit_amount;
            const phaseSeconds: number = phase.durationOfMonths * 30 * 24 * 60 * 60;
            const isLastPhase: boolean = (i === phases.length - 1);
            const phaseEnd: number = !isLastPhase && phase.durationOfMonths > 0 ? currentPhaseStart + phaseSeconds : undefined;

            const phaseConfig: Stripe.SubscriptionScheduleCreateParams.Phase = {
                end_date: phaseEnd,
                items: [{ price: phase.priceId, quantity: 1 }]
            };

            if (i === 0 && trialDurationDays && trialDurationDays > 0)
            {
                phaseConfig.trial_end = startDateSec + trialDurationDays * 24 * 60 * 60;

                trialPhaseData = {
                    trial_days: trialDurationDays,
                    unit_amount: unitAmount,
                    interval_count: intervalCount
                };
            }

            phasesConfigs.push(phaseConfig);

            if (phaseEnd)
            {
                currentPhaseStart = phaseEnd + 1;
            }
        }

        const schedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.create({
            from_subscription: existingSubscriptionId,
            start_date: startDateSec,
            end_behavior: "release"
        });

        const updatedSchedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.update(schedule.id, {
            phases: phasesConfigs
        });

        let subscriptionId: string;

        if (trialPhaseData && updatedSchedule.subscription)
        {
            subscriptionId = typeof updatedSchedule.subscription === "string" ? updatedSchedule.subscription : updatedSchedule.subscription.id;
            await this.stripeManager.stripeClient(stripeAccount).subscriptions.update(subscriptionId, {
                metadata: {
                    needs_trial_backcharge: "true",
                    trial_days: trialPhaseData.trial_days.toString(),
                    unit_amount: trialPhaseData.unit_amount.toString(),
                    interval_count: trialPhaseData.interval_count.toString()
                }
            });
        }

        await LocationServiceImpl.getInstance().update({
            id: locationId,
            stripe_subscription_id: subscriptionId || updatedSchedule.id
        });

        return updatedSchedule;
    }

    /**
     * Create a subscription schedule.
     *
     * @param params - The request body containing subscription schedule data.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails.
     */
    public async createSubscriptionSchedule(params: ICreateSubscriptionScheduleParams): Promise<Partial<Stripe.SubscriptionSchedule>>
    {
        const {
            locationId,
            stripeCustomerId,
            startDate,
            trialDurationDays,
            phases,
            stripeAccount
        } = params;

        const startDateSec: number = Math.floor(startDate / 1000);

        const phasesConfigs: Stripe.SubscriptionScheduleCreateParams.Phase[] = [];
        let currentPhaseStart: number = startDateSec;

        let trialPhaseData: {
            trial_days: number;
            unit_amount: number;
            interval_count: number;
        } | null = null;

        for (let i = 0; i < phases.length; i++)
        {
            const phase: IPhase = phases[i];

            const price: Stripe.Price = await this.stripeManager.stripeClient(stripeAccount).prices.retrieve(phase.priceId);

            if (!price.recurring || !price.unit_amount)
            {
                throw new Error(`Price ${phase.priceId} is not a recurring price or has no unit_amount.`);
            }

            const intervalCount: number = price.recurring.interval_count;
            const unitAmount: number = price.unit_amount;
            const phaseSeconds: number = phase.durationOfMonths * 30 * 24 * 60 * 60;
            const isLastPhase: boolean = (i === phases.length - 1);
            const phaseEnd: number = !isLastPhase && phase.durationOfMonths > 0 ? currentPhaseStart + phaseSeconds : undefined;

            const phaseConfig: Stripe.SubscriptionScheduleCreateParams.Phase = {
                end_date: phaseEnd,
                items: [{ price: phase.priceId, quantity: 1 }]
            };

            if (i === 0 && trialDurationDays && trialDurationDays > 0)
            {
                phaseConfig.trial_end = startDateSec + trialDurationDays * 24 * 60 * 60;

                trialPhaseData = {
                    trial_days: trialDurationDays,
                    unit_amount: unitAmount,
                    interval_count: intervalCount
                };
            }

            phasesConfigs.push(phaseConfig);

            if (phaseEnd)
            {
                currentPhaseStart = phaseEnd + 1;
            }
        }

        const schedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.create({
            customer: stripeCustomerId,
            start_date: startDateSec,
            end_behavior: "release",
            phases: phasesConfigs
        });

        let subscriptionId: string;

        if (trialPhaseData && schedule.subscription)
        {
            subscriptionId = typeof schedule.subscription === "string" ? schedule.subscription : schedule.subscription.id;
            await this.stripeManager.stripeClient(stripeAccount).subscriptions.update(subscriptionId, {
                metadata: {
                    needs_trial_backcharge: "true",
                    trial_days: trialPhaseData.trial_days.toString(),
                    unit_amount: trialPhaseData.unit_amount.toString(),
                    interval_count: trialPhaseData.interval_count.toString()
                }
            });
        }

        await LocationServiceImpl.getInstance().update({
            id: locationId,
            stripe_subscription_id: subscriptionId || schedule.id
        });

        return schedule;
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
