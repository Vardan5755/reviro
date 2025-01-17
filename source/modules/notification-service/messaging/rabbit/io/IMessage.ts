import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import {
    IPeriod,
    ISubscription
} from "@modules/payment-service/services/io/ISubscription";

export interface ICreatePayment
{
    action?: Actions;
    company_id: string;
    customer_id: string;
    location_id: string;
    name: string;
    first_name: string;
    last_name: string;
    phone: string;
    email: string;
    stripe_id?: string;
    source_of_client: string;
    periods?: IPeriod[];
    subscription: ISubscription;
    shipping: IShipping;
}
