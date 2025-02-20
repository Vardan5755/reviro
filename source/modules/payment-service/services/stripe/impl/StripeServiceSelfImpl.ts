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

            await CompanyServiceImpl.getInstance().update({
                id: payment.company_id,
                stripe_subscription_id: typeof checkoutSession.subscription === "string" ? checkoutSession.subscription : checkoutSession.subscription.id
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
