import { IById } from "@common/io/ICustomService";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";

export interface StripeService
{
    createStripeCustomer(body: {}, is_self_onboarding?: boolean): Promise<IStripeEntity>;

    createStripeCustomers(body: {}, is_self_onboarding?: boolean): Promise<void>;

    createOrUpdateCompanySubscription(body: {}): Promise<void>;

    adjustLocationsMidSubscription(companyId: string, incrementBy?: number): Promise<void>;

    cancelStripeSubscription(body: {}): Promise<IStripeEntity>;

    createStripeProduct(body: {}): Promise<IStripeEntity>;

    getStripeCustomer(body: {}): Promise<IStripeEntity>;

    getPrices(body: {}): Promise<Array<IStripeEntity>>;

    addPaymentMethod(body: {}): Promise<string>;

    fetchInvoices(body: Partial<IById>, params: {}): Promise<IPaginatedResult<IStripeEntity>>;
}
