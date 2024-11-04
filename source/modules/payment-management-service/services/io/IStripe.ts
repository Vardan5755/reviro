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
    stripe_id: string;
    company: ICompany;
    subscription: ISubscription;
    product: IStripeEntity;
}

export enum StripeEntityValidationTypes
{
    CUSTOMER = "CUSTOMER",
    SUBSCRIPTION = "SUBSCRIPTION",
    CHARGE = "CHARGE",
    PRODUCT = "PRODUCT",
}
