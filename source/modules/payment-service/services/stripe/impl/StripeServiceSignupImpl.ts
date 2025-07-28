import Company from "@config/db/models/Company";
import { StripeManager } from "@config/stripe/StripeManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ICreateSignupPayment } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {
    ICheckoutSession,
    IStripeEntity,
    StripeEntityValidationTypes
} from "@modules/payment-service/services/stripe/io/IStripe";
import { StripeServiceSignup } from "@modules/payment-service/services/stripe/StripeServiceSignup";
import { PaymentDataValidator } from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ValidationResult } from "joi";
import pino from "pino";
import Stripe from "stripe";
import { PaymentFlowType } from "@modules/payment-service/services/io/PaymentConstants";
import { Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing stripeManager payment.
 */
export class StripeServiceSignupImpl implements StripeServiceSignup
{
    /**
     * Singleton instance of StripeServiceSignup.
     * @private
     */
    private static instance: StripeServiceSignup;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeServiceSignupImpl.getInstance() instead of new.");
        }

        this.stripeManager = StripeManager.getInstance();
    }

    /**
     * Gets the singleton instance of StripeServiceSignup.
     *
     * @returns The singleton instance of StripeServiceSignup.
     */
    public static getInstance(): StripeServiceSignup
    {
        if (!StripeServiceSignupImpl.instance)
        {
            StripeServiceSignupImpl.instance = new StripeServiceSignupImpl(Enforce);
        }

        return StripeServiceSignupImpl.instance;
    }

    /**
     * Generate a Stripe Checkout session.
     *
     * @param payment - The request body containing payment data.
     * @param transaction - The transaction object for database operations (optional).
     * @returns The generated stripeManager checkout session.
     * @throws ValidationError if validation fails.
     * @throws ServerError if checkout session generation fails.
     */
    public async createSignupCheckoutSession(payment: ICreateSignupPayment, transaction?: Transaction): Promise<ICheckoutSession>
    {
        let customer: ICustomer;

        try
        {
            customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email: payment.email }, false, { include: [Company], transaction });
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
            const stripeCustomer: IStripeEntity = await StripeServiceImpl.getInstance().createPlainStripeCustomer(payment, transaction);
            const stripeClient = this.stripeManager.stripeClient(payment.stripe_account);

            const trialDays: number = Number(payment.subscription.trial_duration) || 0;

            const metadata = {
                flow: PaymentFlowType.SIGNUP,
                create_payment: JSON.stringify({
                    email: payment.email,
                    company_id: payment.company_id,
                    stripe_account: payment.stripe_account
                })
            };

            const sessionCreateParams: Stripe.Checkout.SessionCreateParams = { metadata, subscription_data:{} };

            if (trialDays > 0)
            {
                sessionCreateParams.subscription_data = {
                    trial_period_days: trialDays,
                    metadata: {
                        trial_days : trialDays.toString(),
                        needs_trial_backcharge : "false"
                    }
                };
            }

            const checkoutSession: Stripe.Checkout.Session = await stripeClient.checkout.sessions.create({
                mode: "subscription",
                customer: stripeCustomer.id,
                line_items: [
                    {
                        price: payment.price_id,
                        quantity: 1
                    }
                ],
                allow_promotion_codes: true,
                payment_method_collection: "always",
                ui_mode: "embedded",
                redirect_on_completion: "never",
                customer_update: {
                    name: "auto",
                    address: "auto"
                },
                payment_method_types: [
                    "sepa_debit",
                    "card"
                ],
                billing_address_collection: "required",
                custom_fields: [
                    {
                        key: "company_name",
                        label: { type: "custom", custom: "Company Name" },
                        type: "text"
                    }
                ],
                ...sessionCreateParams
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
