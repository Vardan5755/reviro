import { createLogger } from "@utils/logger/Log";
import AmqpConnectionBuilder, {
    AmqpConnectionManager,
    ChannelWrapper
} from "amqp-connection-manager";
import { ConfirmChannel, Message } from "amqplib";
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
     * The name of the payment command queue.
     *
     * @private
     */
    private readonly _paymentCommandQueue: string;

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
        this._paymentCommandQueue = `${this.config.rabbitConnectionConfig.options.clientProperties.applicationName}-${this.config.rabbitQueueConfig.paymentCommandQueue}`;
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
            setup: (channel: ConfirmChannel) =>
                Promise.all([
                    channel.prefetch(5),

                    channel.assertExchange(
                        Config.getInstance().rabbitExchangeConfig.paymentChangesExchangeName,
                        Config.getInstance().rabbitExchangeConfig.paymentChangesExchangeType,
                        { durable: true }
                    ),

                    channel.assertQueue(this._paymentCommandQueue, {
                        durable: true,
                        autoDelete: false
                    }),
                    channel.bindQueue(
                        this._paymentCommandQueue,
                        this.config.rabbitExchangeConfig.paymentChangesExchangeName,
                        this.config.rabbitExchangeConfig.paymentChangesRoutingKey
                    ),
                    channel.consume(this._paymentCommandQueue, this.updateHandler, { noAck: false })
                ])
        });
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

    private updateHandler: (message: Message) => Promise<void> = async (message: Message): Promise<void> =>
    {
        const messageData = this.parseMessageToJson(message.content.toString());

        if (!messageData)
        {
            this._amqpChannelWrapper.ack(message);

            return;
        }

        try
        {
            // TODO: Implement the update handling logic here
            this._amqpChannelWrapper.ack(message);
        }
        catch (err)
        {
            logger.error("Message handling error:", err);
            this._amqpChannelWrapper.nack(message);
        }
    };

    /**
     * Handler for when the AMQP connection is ready.
     */
    private onAMQPReadyHandler = (): void =>
    {
        this._amqpConnectionManager.removeListener("connectFailed", this.onAMQPConnectFailedHandler);
        logger.info("Connected to RabbitMQ");
    };

    /**
     * Handler for when the AMQP connection is disconnected.
     *
     * @param exception - The exception that caused the disconnection.
     */
    private onAMQPDisconnectHandler = ({ err }: { err: Error }): void =>
    {
        if (!this._isShutdown)
        {
            logger.error("Disconnected from RabbitMQ:", err);
        }
    };

    /**
     * Handler for when the AMQP connection fails.
     *
     * @param exception - The exception that caused the connection failure.
     */
    private onAMQPConnectFailedHandler = ({ err }: { err: Error }): void =>
    {
        logger.error("Connection to RabbitMQ failed:", err);
    };

    /**
     * Parses a raw message string to JSON.
     *
     * @param {string} dataRaw - The raw message string.
     * @returns {Object|null} The parsed JSON object or null if parsing fails.
     */
    private parseMessageToJson(dataRaw: string): {} | null
    {
        try
        {
            return JSON.parse(dataRaw);
        }
        catch (err)
        {
            logger.error(`Failed to parse message as JSON: '${dataRaw}'`);

            return null;
        }
    }
}
