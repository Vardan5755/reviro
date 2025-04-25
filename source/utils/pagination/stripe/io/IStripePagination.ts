import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import { InvoiceStatus } from "@modules/payment-service/services/stripe/io/IStripe";

export interface StripePaginationParams
{
    limit: number;
    page: number;
    status?: InvoiceStatus;
    stripe_account?: StripeAccounts;
    should_filter?: boolean;
}
