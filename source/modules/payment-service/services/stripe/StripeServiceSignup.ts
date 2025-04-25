import { IStripeEntity } from "@modules/payment-service/services/stripe/io/IStripe";
import { ICreateSignupPayment } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { Transaction } from "sequelize";

export interface StripeServiceSignup
{
    createSignupCheckoutSession(body: ICreateSignupPayment, transaction?: Transaction): Promise<IStripeEntity>;
}
