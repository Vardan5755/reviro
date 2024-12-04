/**
 * Interface representing the configuration for a RabbitMQ queue.
 */
export interface IRabbitQueueConfig
{
    paymentCommandQueue: string;
    metricsCommandQueue: string;
}
