import { StripeSourceOfClients } from "@config/stripe/io/StripeSourceOfClients";
import {
    InvoiceStatus
} from "@modules/payment-service/services/stripe/io/IStripe";

export interface StripePaginationParams
{
    limit: number;
    page: number;
    status?: InvoiceStatus;
    source_of_client?: StripeSourceOfClients;
}
