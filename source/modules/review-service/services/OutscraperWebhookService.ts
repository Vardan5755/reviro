/**
 * Service interface for handling Outscraper webhooks.
 */
export interface OutscraperWebhookService
{
    handleWebhook(data: {}): Promise<void>;
}
