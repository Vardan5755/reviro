export interface IInvoice
{
    id: string;
    object: string;
    status: string;
    amount_due: number;
    amount_paid: number;
    amount_remaining: number;
    amount_shipping: number;
    currency: string;
    due_date: number;
    default_payment_method: string;
    customer_email: string;
    customer_name: string;
    customer_phone: string;
    description: string;
    invoice_pdf: string;
    "number": string;
    paid: boolean;
    created: number;
}
