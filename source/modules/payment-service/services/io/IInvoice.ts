export interface IInvoice
{
    id: string;
    object: string;
    status: string;
    amount_due: string;
    amount_paid: string;
    amount_remaining: string;
    amount_shipping: string;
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
