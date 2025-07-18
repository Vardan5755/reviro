import { IById } from "@common/io/ICustomService";
import { ICreatePayment } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { IStripeEntity } from "@modules/payment-service/services/stripe/io/IStripe";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { Transaction } from "sequelize";
import { ILocation } from "@modules/location-service/services/io/ILocation";

export interface StripeService
{
    createStripeCustomer(body: {}, transaction?: Transaction, is_self_onboarding?: boolean): Promise<IStripeEntity>;

    createPlainStripeCustomer(body: {}, transaction?: Transaction): Promise<IStripeEntity>;

    createStripeCustomers(body: {}, is_self_onboarding?: boolean): Promise<void>;

    createOrUpdateCompanySubscription(body: {}, transaction?: Transaction): Promise<void>;

    createCompanySubscription(paymentData: ICreatePayment): Promise<IStripeEntity>;

    adjustLocationsMidSubscription(companyId: string, incrementBy?: number, locations?: ILocation[]): Promise<void>;

    cancelStripeSubscription(body: {}): Promise<IStripeEntity>;

    createStripeProduct(body: {}): Promise<IStripeEntity>;

    getStripeCustomer(body: {}): Promise<IStripeEntity>;

    getPrices(body: {}): Promise<Array<IStripeEntity>>;

    getProductPrices(body: {}): Promise<Array<IStripeEntity>>;

    getPrice(body: {}): Promise<IStripeEntity>;

    addPaymentMethod(body: {}): Promise<string>;

    fetchInvoices(body: Partial<IById>, params: {}): Promise<IPaginatedResult<IStripeEntity>>;

    payAllOpenInvoices(stripeAccount: string, customerId: string): Promise<void>;

}
