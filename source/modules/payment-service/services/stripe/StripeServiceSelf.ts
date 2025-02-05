import {
    ICreatePayment
} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";

export interface StripeServiceSelf
{
    createStripeCheckoutSession(body: {}): Promise<IStripeEntity>;

    createCompanySubscriptionSchedule(paymentData: Partial<ICreatePayment>, subscriptionId: string, stripeAccount?: string): Promise<IStripeEntity>;
}
