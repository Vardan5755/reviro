export interface StripeWebhookService
{
    handleWebhook(data: {}): Promise<void>;
}
