export enum StripeEventTypes
{
    INVOICE_CREATED = "invoice.created",
    PAYMENT_INTENT_SUCCEEDED = "payment_intent.succeeded",
    PAYMENT_METHOD_ATTACHED = "payment_method.attached",
    CHECKOUT_SESSION_COMPLETED = "checkout.session.completed",
    SUBSCRIPTION_UPDATED = "customer.subscription.updated",
}
