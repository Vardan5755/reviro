import { IStripeEntity } from "./io/IStripe";

export interface PaymentManagementService
{
    createStripeCustomer(body: {}): Promise<IStripeEntity>;

    createStripeSubscription(body: {}): Promise<IStripeEntity>;

    createStripeProduct(body: {}): Promise<IStripeEntity>;

    chargeCustomer(body: {}): Promise<IStripeEntity>;

    getStripeCustomer(body: {}): Promise<IStripeEntity>;

    addPaymentMethod(body: {}): Promise<IStripeEntity>;

    cancelStripeSubscription(body: {}): Promise<IStripeEntity>;

    handleWebhook(data: {}): Promise<void>;
}
