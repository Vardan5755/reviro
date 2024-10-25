export interface ICustomer extends IStripeEntity
{
    email: string;
    invoice_prefix: string;
}

export interface IProduct extends IStripeEntity
{

}

export interface ISubscription extends IStripeEntity
{
    plan: {
        amount: string;
    };
    currency: string;
}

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

export enum StripeEntityValidationTypes
{
    CUSTOMER = "CUSTOMER",
    SUBSCRIPTION = "SUBSCRIPTION",
    CHARGE = "CHARGE",
    PRODUCT = "PRODUCT",
}
