import { IById } from "@common/io/ICustomService";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";

export interface StripeService
{
    createStripeCustomer(body: {}): Promise<IStripeEntity>;

    createCustomerSubscriptions(body: {}): Promise<void>;

    createScheduleForExistingSubscription(body: {}, subscriptionId: string): Promise<IStripeEntity>;

    cancelStripeSubscription(body: {}): Promise<IStripeEntity>;

    createStripeProduct(body: {}): Promise<IStripeEntity>;

    createStripeCheckoutSession(body: {}): Promise<IStripeEntity>;

    getStripeCustomer(body: {}): Promise<IStripeEntity>;

    getPrices(body: {}): Promise<Array<IStripeEntity>>;

    addPaymentMethod(body: {}): Promise<string>;

    fetchInvoices(body: Partial<IById>, params: {}): Promise<IPaginatedResult<IStripeEntity>>;
}
