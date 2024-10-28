import { ICompany } from "../../../company-management-service/services/io/ICompany";
import { ISubscription } from "./ISubscription";

export interface ICustomer extends IStripeEntity
{
    email: string;
    invoice_prefix: string;
}

export interface IProduct extends IStripeEntity
{

}

// export interface ISubscription extends IStripeEntity
// {
//     plan: {
//         amount: string;
//     };
//     currency: string;
// }

export interface ICharge extends IStripeEntity
{
    amount: string;
    currency: string;
}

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
