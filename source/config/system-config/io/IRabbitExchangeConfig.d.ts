/**
 * Interface representing the configuration for RabbitMQ location changes.
 */
export interface IRabbitExchangeConfig
{
    paymentChangesExchangeName: string;
    paymentChangesExchangeType: "" | "match" | "direct" | "headers" | "topic" | "fanout";
    paymentChangesRoutingKey: string;
}
