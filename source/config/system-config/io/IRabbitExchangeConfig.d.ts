/**
 * Interface representing the configuration for RabbitMQ location changes.
 */
export interface IRabbitExchangeConfig
{
    systemChangesExchangeName: string;
    metricsChangesExchangeName: string;
    exchangeType: "" | "match" | "direct" | "headers" | "topic" | "fanout";
    systemChangesRoutingKey: string;
    paymentChangesRoutingKey: string;
    notificationChangesRoutingKey: string;
    metricsChangesRoutingKey: string;
    outscraperWebhookChangesRoutingKey: string;
    fileGenerationChangesRoutingKey: string;
}
