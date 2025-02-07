export interface WebhookService
{
    handleWebhook(data: {}): Promise<void>;
}
