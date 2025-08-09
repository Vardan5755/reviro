import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { MessageBrokerError } from "@errors/MessageBrokerError";
import { ConsumerRegistry } from "@modules/notification-service/messaging/rabbit/ConsumerRegistry";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { createLogger } from "@utils/logger/Log";
import AmqpConnectionBuilder, { AmqpConnectionManager, ChannelWrapper } from "amqp-connection-manager";
import { PublishOptions } from "amqp-connection-manager/dist/esm/ChannelWrapper";
import { Channel, ConsumeMessage } from "amqplib";
import dotenv from "dotenv";
import pino from "pino";
import { ServiceManager } from "../ServiceManager";
import Config from "../system-config/Config";

dotenv.config();

/**
 * Logger instance for the RabbitManager class.
 */
const logger: pino.Logger = createLogger(module);

/**
 * Class responsible for managing RabbitMQ connections and handling application updates.
 */
export class RabbitManager extends ServiceManager
{
    /**
     * Singleton instance of the RabbitManager class.
     *
     * @private
     */
    private static instance: RabbitManager;

    /**
     * The consumer registry.
     *
     * @private
     */
    private consumerRegistry: ConsumerRegistry;

    /**
     * The AMQP connection manager.
     *
     * @private
     */
    private _amqpConnectionManager: AmqpConnectionManager;

    /**
     * The AMQP channel wrapper.
     *
     * @private
     */
    private _amqpChannelWrapper: ChannelWrapper;

    /**
     * Flag indicating if the RabbitMQ connection is shutdown.
     *
     * @private
     */
    private _isShutdown: boolean = false;

    /**
     * Constructor for the RabbitManager class.
     *
     * @private
     */
    private readonly config: Config;

    /**
     * Constructor for the RabbitManager class.
     *
     * @private
     */
    private constructor()
    {
        super();
        this.config = Config.getInstance();
    }

    /**
     * Returns the singleton instance of RabbitManager.
     */
    public static getInstance(): RabbitManager
    {
        if (!RabbitManager.instance)
        {
            RabbitManager.instance = new RabbitManager();
        }

        return RabbitManager.instance;
    }

    /**
     * Connects to RabbitMQ and sets up the channel to listen for application updates.
     */
    public async connect(): Promise<void>
    {
        this._amqpConnectionManager = AmqpConnectionBuilder.connect(
            [process.env.RABBIT_HOST || this.config.rabbitConnectionConfig.host],
            {
                heartbeatIntervalInSeconds: this.config.rabbitConnectionConfig.heartbeatSeconds,
                reconnectTimeInSeconds: this.config.rabbitConnectionConfig.reconnectSeconds,
                connectionOptions: this.config.rabbitConnectionConfig.options
            }
        );

        this._amqpConnectionManager.on("connect", this.onAMQPReadyHandler);
        this._amqpConnectionManager.on("disconnect", this.onAMQPDisconnectHandler);
        this._amqpConnectionManager.on("connectFailed", this.onAMQPConnectFailedHandler);

        this._amqpChannelWrapper = this._amqpConnectionManager.createChannel({
            json: true,
            setup: (channel: Channel): Promise<void> => this.setupQueuesAndHandlers(channel)
        });

        this.consumerRegistry = ConsumerRegistry.getInstance(this._amqpChannelWrapper);
    }

    /**
     * Gracefully stops the RabbitMQ connection.
     */
    public async gracefulStop(): Promise<void>
    {
        this._isShutdown = true;
        await this._amqpChannelWrapper?.close();
        await this._amqpConnectionManager?.close();
    }

    /**
     * Sets up the queues and handlers for the RabbitMQ channel.
     *
     * @param channel - The RabbitMQ channel.
     */
    private async setupQueuesAndHandlers(channel: Channel): Promise<void>
    {
        const { exchanges, queues } = RabbitConfig;

        await channel.prefetch(50);
        await channel.assertExchange(exchanges.systemChangesExchange.name, exchanges.systemChangesExchange.type, { durable: true });
        await channel.assertExchange(exchanges.metricsChangesExchange.name, exchanges.metricsChangesExchange.type, { durable: true });

        await Promise.all(Object.keys(queues).map(async (queueKey: string): Promise<void> =>
        {
            const queue = queues[queueKey];
            await channel.assertQueue(queue.name, {
                durable: true,
                autoDelete: false,
                exclusive: queue.exclusive ?? false
            });

            await channel.bindQueue(queue.name, queue.exchange, queue.bindingKey);

            const handler: Consumer = this.consumerRegistry.getHandler(queueKey);
            await channel.consume(queue.name, (msg: ConsumeMessage): Promise<void> => handler.handle(msg), { noAck: false });
        }));
    }

    /**
     * Publishes a message to the specified exchange and routing key.
     *
     * @param exchange - The exchange to publish the message to.
     * @param routingKey - The routing key for the message.
     * @param data - The message data.
     * @param options - The message options.
     */
    public async publish(
        data: {},
        exchange: string = this.config.rabbitExchangeConfig.systemChangesExchangeName,
        routingKey: string = this.config.rabbitExchangeConfig.paymentChangesRoutingKey,
        options: PublishOptions = {
            persistent: true,
            headers: { "x-delay": 5000 }
        }): Promise<void>
    {
        try
        {
            await this.consumerRegistry.getChannel().publish(exchange, routingKey, data, options);
        }
        catch (error)
        {
            logger.error(`Failed to publish message to exchange: ${error.message}`);
            throw new MessageBrokerError(MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED, error.message);
        }
    }

    /**
     * Publishes a message to the specified queue.
     *
     * @param queue - The queue to publish the message to.
     * @param data - The message data.
     * @param options - The message options.
     */
    public async publishToQueue(
        data: {},
        queue: string = `${this.config.rabbitConnectionConfig.options.clientProperties.applicationName}-${this.config.rabbitQueueConfig.outscraperWebhookCommandQueue}`,
        options: PublishOptions = {
            persistent: true,
            headers: { "x-delay": 5000 }
        }): Promise<void>
    {
        try
        {
            await this.consumerRegistry.getChannel().sendToQueue(queue, data, options);
        }
        catch (error)
        {
            logger.error(`Failed to publish message to queue: ${error.message}`);
            throw new MessageBrokerError(MessageBrokerError.PUBLISH_TO_QUEUE_FAILED, error.message);
        }
    }

    /**
     * Handler for when the AMQP connection is ready.
     */
    private onAMQPReadyHandler: () => void = (): void =>
    {
        this._amqpConnectionManager.removeListener("connectFailed", this.onAMQPConnectFailedHandler);
    };

    /**
     * Handler for when the AMQP connection is disconnected.
     *
     * @param exception - The exception that caused the disconnection.
     */
    private onAMQPDisconnectHandler: ({ err }: {
        err: Error;
    }) => void = ({ err }: { err: Error }): void =>
        {
            if (!this._isShutdown)
            {
                logger.error(`Disconnected from RabbitMQ: ${err.message}`);
            }
        };

    /**
     * Handler for when the AMQP connection fails.
     *
     * @param exception - The exception that caused the connection failure.
     */
    private onAMQPConnectFailedHandler: ({ err }: {
        err: Error;
    }) => void = ({ err }: { err: Error }): void =>
        {
            logger.error(`Connection to RabbitMQ failed: ${err["code"]}:${err.message}`);
        };
}
