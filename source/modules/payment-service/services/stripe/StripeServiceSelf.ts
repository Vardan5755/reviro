import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";

export interface StripeServiceSelf
{
    createStripeCheckoutSession(body: {}): Promise<IStripeEntity>;
}
