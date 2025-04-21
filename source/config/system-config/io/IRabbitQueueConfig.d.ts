/**
 * Interface representing the configuration for a RabbitMQ queue.
 */
export interface IRabbitQueueConfig
{
    notificationCommandQueue: string;
    paymentCommandQueue: string;
    metricsCommandQueue: string;
    outscraperWebhookCommandQueue: string;
    fileGenerationCommandQueue: string;
}
