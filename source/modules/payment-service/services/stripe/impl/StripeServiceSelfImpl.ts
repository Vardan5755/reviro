import Company from "@config/db/models/Company";
import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import {
    ICreatePayment
} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {
    IntervalCount
} from "@modules/payment-service/services/io/ISubscription";
import {
    StripeServiceImpl
} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {
    ICheckoutSession,
    ICreateSubscriptionScheduleParams,
    IPhase,
    IStripeEntity,
    StripeEntityValidationTypes
} from "@modules/payment-service/services/stripe/io/IStripe";
import {
    StripeServiceSelf
} from "@modules/payment-service/services/stripe/StripeServiceSelf";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ValidationResult } from "joi";
import pino from "pino";
import Stripe from "stripe";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing stripeManager payment.
 */
export class StripeServiceSelfImpl implements StripeServiceSelf
{
    /**
     * Singleton instance of StripeServiceSelf.
     * @private
     */
    private static instance: StripeServiceSelf;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeServiceSelfImpl.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
    }

    /**
     * Gets the singleton instance of StripeServiceSelf.
     *
     * @returns The singleton instance of StripeServiceSelf.
     */
    public static getInstance(): StripeServiceSelf
    {
        if (!StripeServiceSelfImpl.instance)
        {
            StripeServiceSelfImpl.instance = new StripeServiceSelfImpl(Enforce);
        }

        return StripeServiceSelfImpl.instance;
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
        let customer: ICustomer;

        try
        {
            customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email: payment.email }, false, { include: [Company] });
        }
        catch (error)
        {
            const errMessage: string = `Failed to fetch customer: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        if (customer?.companies?.length)
        {
            payment.customer_id = customer.customer_id;
            payment.company_id = customer.companies[0].company_id;
        }

        try
        {
            const stripeCustomer: IStripeEntity = await StripeServiceImpl.getInstance().createStripeCustomer(payment, true);
            const stripeClient = this.stripeManager.stripeClient(payment.stripe_account);

            const billingIntervalPriceId: string = payment.annual_price_id ? payment.annual_price_id : payment.monthly_price_id;
            const baseTotalPrice: number = payment.subscription.licence_fee;
            const licenceBillingCycle: string = payment.subscription.licence_billing_cycle;
            const baseDuration: number = IntervalCount[licenceBillingCycle];
            const trialDays: number = payment.subscription.trial_duration || 0;

            let totalDiscount: number = 0;

            for (const phase of payment.periods)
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

            totalDiscount = Math.round(totalDiscount * 100) / 100;
            const totalAmount: number = Math.round((baseTotalPrice - totalDiscount) * 100) / 100;

            const metadata = {
                total_amount: totalAmount.toFixed(2),
                duration: baseDuration.toString(),
                unit_amount: (totalAmount / baseDuration).toFixed(2),
                create_payment: JSON.stringify({
                    email: payment.email,
                    periods: payment.periods,
                    subscription: payment.subscription,
                    stripe_account: payment.stripe_account
                })
            };

            const sessionCreateParams: Stripe.Checkout.SessionCreateParams = { metadata, subscription_data:{} };

            if (trialDays > 0)
            {
                sessionCreateParams.subscription_data = {
                    trial_end : Math.floor(Date.now() / 1000) + trialDays * 24 * 60 * 60,
                    metadata: {
                        trial_days : trialDays.toString(),
                        needs_trial_backcharge : "true"
                    }
                };
            }

            if (totalAmount < baseTotalPrice)
            {
                const coupon: Stripe.Coupon = await this.createDiscountCoupon(payment.stripe_account, totalDiscount);
                sessionCreateParams.discounts = [{ coupon: coupon.id }];
            }

            const checkoutSession: Stripe.Checkout.Session = await stripeClient.checkout.sessions.create({
                mode: "subscription",
                customer: stripeCustomer.id,
                line_items: [
                    {
                        price: payment.one_off_price_id,
                        quantity: 1
                    },
                    {
                        price: billingIntervalPriceId,
                        quantity: 1
                    }
                ],
                allow_promotion_codes: true,
                payment_method_collection: "always",
                ui_mode: "embedded",
                redirect_on_completion: "never",
                ...sessionCreateParams,
                metadata
            });

            return <ICheckoutSession> this.validate(checkoutSession, StripeEntityValidationTypes.CHECKOUT_SESSION);
        }
        catch (error)
        {
            const errMessage: string = `Failed to create checkout session: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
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
     * Create subscription schedule.
     *
     * @param paymentData - The request body containing payment data.
     * @param subscriptionId - The existing subscription id.
     * @param stripeAccount - The stripe account to use.
     * @returns The created subscription schedule.
     * @throws ValidationError if validation fails.
     * @throws ServerError if subscription schedule creation fails
     */
    public async createCompanySubscriptionSchedule(paymentData: Partial<ICreatePayment>, subscriptionId: string, stripeAccount: string): Promise<IStripeEntity>
    {
        return {} as IStripeEntity;
        // let phases: IPhase[] = paymentData.periods.map((period: IPeriod): IPhase => ({
        //     durationOfMonths: parseInt(period.period),
        //     priceId: period.price_id
        // }));
        //
        // if (!phases || phases.length === 0)
        // {
        //     phases = [
        //         {
        //             durationOfMonths: paymentData.subscription.duration,
        //             priceId: paymentData.subscription.price_id
        //         }
        //     ];
        // }
        //
        // const sumOfProvidedPhases: number = phases.reduce((sum: number, phase: IPhase): number => sum + phase.durationOfMonths, 0);
        // const remainder: number = paymentData.subscription.duration - sumOfProvidedPhases;
        //
        // if (remainder < 0)
        // {
        //     throw new Error("The sum of provided phases exceeds the total subscription duration.");
        // }
        // if (remainder > 0)
        // {
        //     phases.push({
        //         durationOfMonths: remainder,
        //         priceId: paymentData.subscription.price_id
        //     });
        // }
        //
        // try
        // {
        //     const schedule: Partial<Stripe.SubscriptionSchedule> = await this.createSubscriptionSchedule({
        //         companyId: paymentData.company_id,
        //         startDate: paymentData.subscription.start_date,
        //         trialDurationDays: paymentData.subscription.trial_duration,
        //         stripeAccount: stripeAccount || paymentData.stripe_account,
        //         phases,
        //         quantity: paymentData.locationsCount,
        //         subscriptionId
        //     });
        //
        //     return <IStripeEntity> this.validate(schedule, StripeEntityValidationTypes.SUBSCRIPTION_SCHEDULE);
        // }
        // catch (error)
        // {
        //     throw new ServerError(ServerError.INTERNAL, `Failed to create subscription:  ${error.message}`);
        // }
    }

    /**
     * Create a subscription schedule.
     *
     * @param params - The request body containing subscription schedule data.
     * @returns The created subscription schedule.
     * @throws ServerError if subscription schedule creation fails.
     */
    public async createSubscriptionSchedule(params: ICreateSubscriptionScheduleParams): Promise<Partial<Stripe.SubscriptionSchedule>>
    {
        const {
            companyId,
            startDate,
            trialDurationDays,
            phases,
            stripeAccount,
            quantity,
            subscriptionId: existingSubscriptionId
        } = params;

        const schedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.create({
            from_subscription: existingSubscriptionId
        });

        const freshSchedule: Stripe.SubscriptionSchedule = await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.retrieve(schedule.id, { expand: ["phases"] });

        const existingPhases: Stripe.SubscriptionSchedule.Phase[] = freshSchedule.phases || [];
        const newPhases: Stripe.SubscriptionScheduleUpdateParams.Phase[] = [];

        let trialPhaseData: {
            trial_days: number;
            unit_amount: number;
            interval_count: number;
        } | null = null;

        let currentAnchor: number;

        if (existingPhases.length > 0)
        {
            const currentPhase = existingPhases[0];

            currentAnchor = currentPhase.start_date;
        }
        else
        {
            currentAnchor = Math.floor(startDate / 1000);
        }

        let phaseStart: number = currentAnchor;

        for (let i = 0; i < phases.length; i++)
        {
            const phaseInput: IPhase = phases[i];

            const price: Stripe.Price = await this.stripeManager.stripeClient(stripeAccount).prices.retrieve(phaseInput.priceId);

            if (!price.recurring || !price.unit_amount)
            {
                throw new Error(
                    `Price ${phaseInput.priceId} is not a recurring price or has no unit_amount.`
                );
            }

            const intervalCount: number = price.recurring.interval_count;
            const unitAmount: number = price.unit_amount;

            const phaseSeconds: number = phaseInput.durationOfMonths * 30 * 24 * 60 * 60;

            const isLastPhase: boolean = i === phases.length - 1;
            const phaseEnd: number = !isLastPhase && phaseInput.durationOfMonths > 0 ? phaseStart + phaseSeconds : undefined;

            const phaseConfig: Stripe.SubscriptionScheduleUpdateParams.Phase = {
                start_date: phaseStart,
                ...(phaseEnd ? { end_date: phaseEnd } : {}),
                items: [
                    {
                        price: phaseInput.priceId,
                        quantity: quantity || 1
                    }
                ]
            };

            if (i === 0 && trialDurationDays && trialDurationDays > 0)
            {
                phaseConfig.trial_end = phaseStart + trialDurationDays * 24 * 60 * 60;

                trialPhaseData = {
                    trial_days: trialDurationDays,
                    unit_amount: unitAmount,
                    interval_count: intervalCount
                };
            }

            newPhases.push(phaseConfig);

            if (phaseEnd)
            {
                phaseStart = phaseEnd;
            }
        }

        await this.stripeManager.stripeClient(stripeAccount).subscriptionSchedules.update(schedule.id, {
            phases: newPhases,
            end_behavior: "release"
        });

        const subscriptionId: string = typeof schedule.subscription === "string" ? schedule.subscription : schedule.subscription?.id;

        if (trialPhaseData && subscriptionId)
        {
            await this.stripeManager.stripeClient(stripeAccount).subscriptions.update(subscriptionId, {
                metadata: {
                    needs_trial_backcharge: "true",
                    trial_days: trialPhaseData.trial_days.toString(),
                    unit_amount: trialPhaseData.unit_amount.toString(),
                    interval_count: trialPhaseData.interval_count.toString()
                }
            });
        }

        await CompanyServiceImpl.getInstance().update({
            id: companyId,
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

function Enforce(): void
{
}
