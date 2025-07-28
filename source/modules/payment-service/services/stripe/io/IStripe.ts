export interface IStripeEntity
{
    id: string;
    object?: string;
    created?: number;
}

export interface IPrice extends IStripeEntity
{
    product: string;
    unit_amount: number;
    active: boolean;
    type: "one_time" | "recurring";
    billing_scheme: "per_unit" | "tiered";
    currency: string;
    internal_amount?: string;
    recurring: IRecurring;
}

export interface IRecurring
{
    interval: "day" | "week" | "month" | "year";
    interval_count: number;
}

export interface ICreateSubscriptionParams
{
    stripeCustomerId: string;
    priceId: string;
    totalAmount: number;
    durationInMonths: number;
    stripeAccount: string;
    quantity: number;
    trialDays: number;
    totalDiscount: number;
    baseTotalPrice: number;
}

export interface ICreateSubscriptionScheduleParams
{
    stripeCustomerId?: string;
    companyId: string;
    quantity: number;
    startDate: number;
    trialDurationDays: number;
    stripeAccount: string;
    subscriptionId?: string;
    phases: IPhase[];
}

export interface IPhase
{
    durationOfMonths: number;
    priceId: string;
}

export interface ICheckoutSession extends IStripeEntity
{
    client_secret: string;
}

export type InvoiceStatus =
    "draft"
    | "open"
    | "paid"
    | "uncollectible"
    | "void";

export enum LicenceBillingCycle
{
    MONTHLY = "monthly",
    QUARTERLY = "quarterly",
    SEMI_ANNUALLY = "semi-annually",
    ANNUALLY = "annually",
    BI_ANNUALLY = "bi-annually"
}

export const LicenceBillingCycleMap: Record<LicenceBillingCycle, number> = {
    [LicenceBillingCycle.MONTHLY]: 1,
    [LicenceBillingCycle.QUARTERLY]: 3,
    [LicenceBillingCycle.SEMI_ANNUALLY]: 6,
    [LicenceBillingCycle.ANNUALLY]: 12,
    [LicenceBillingCycle.BI_ANNUALLY]: 24
};

export enum StripeEntityValidationTypes
{
    CUSTOMER = "CUSTOMER",
    SUBSCRIPTION = "SUBSCRIPTION",
    SUBSCRIPTION_SCHEDULE = "SUBSCRIPTION_SCHEDULE",
    CHARGE = "CHARGE",
    PRODUCT = "PRODUCT",
    PRICE = "PRICE",
    PRICES = "PRICES",
    ALL_INVOICES = "ALL_INVOICES",
    CHECKOUT_SESSION = "CHECKOUT_SESSION"
}

export enum TaxIdDatumType
{
    EU_VAT = "eu_vat"
}

export enum PortalTypes
{
    PAYMENT_METHOD_UPDATE  = "payment_method_update",
    SUBSCRIPTION_UPDATE = "subscription_update",
    SUBSCRIPTION_CANCEL = "subscription_cancel",
    INVOICE_LIST = "invoice_list"
}
