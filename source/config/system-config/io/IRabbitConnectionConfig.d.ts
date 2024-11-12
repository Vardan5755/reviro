/**
 * Interface representing the configuration for a RabbitMQ connection.
 */
export interface IRabbitConnectionConfig
{
    host: string;
    heartbeatSeconds: number;
    reconnectSeconds: number;
    options: {
        noDelay: boolean;
        keepAlive: boolean;
        clientProperties: {
            applicationName: string;
        };
    };
}
