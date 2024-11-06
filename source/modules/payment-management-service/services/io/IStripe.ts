import {
    ICompany
} from "../../../company-management-service/services/io/ICompany";
import { ISubscription } from "./ISubscription";

export interface IStripeEntity
{
    id: string;
    object: string;
    created: string;
}

export interface ICreateSubscription
{
    subscription_body: {
        location_id: string;
        company_id: string;
        currency: string;
        recurring: {
            interval: string;
            interval_count: number;
        };
        phases: Array<{
            trial: number;
            price_id: string;
            iterations: number;
        }>;
    };
    company: ICompany;
    subscription: ISubscription;
}

export enum StripeEntityValidationTypes
{
    CUSTOMER = "CUSTOMER",
    SUBSCRIPTION = "SUBSCRIPTION",
    CHARGE = "CHARGE",
    PRODUCT = "PRODUCT",
    SUBSCRIPTION_SCHEDULE = "SUBSCRIPTION_SCHEDULE",
}
