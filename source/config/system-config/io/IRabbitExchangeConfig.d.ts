/**
 * Interface representing the configuration for RabbitMQ location changes.
 */
export interface IRabbitExchangeConfig
{
    systemChangesExchangeName: string;
    systemChangesExchangeType: "" | "match" | "direct" | "headers" | "topic" | "fanout";
    systemChangesRoutingKey: string;
    paymentChangesRoutingKey: string;
}
