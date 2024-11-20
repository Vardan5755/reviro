import { IStripeEntity } from "../io/IStripe";

export interface StripeManagementService
{
    createStripeCustomer(body: {}): Promise<IStripeEntity>;

    createStripeSubscription(body: {}): Promise<IStripeEntity>;

    cancelStripeSubscription(body: {}): Promise<IStripeEntity>;

    createStripeProduct(body: {}): Promise<IStripeEntity>;

    chargeCustomer(body: {}): Promise<IStripeEntity>;

    getStripeCustomer(body: {}): Promise<IStripeEntity>;

    getPrices(body: {}): Promise<Array<IStripeEntity>>;

    addPaymentMethod(body: {}): Promise<IStripeEntity>;

    handleWebhook(data: {}): Promise<void>;
}
