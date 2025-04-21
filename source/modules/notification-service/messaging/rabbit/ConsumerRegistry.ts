import { MetricsCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler";
import {
    NotificationCommandHandler
} from "@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler";
import { PaymentCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler";
import { ReviewsCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/ReviewsCommandHandler";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { ChannelWrapper } from "amqp-connection-manager";
import { FileGenerationHandler } from "@modules/notification-service/messaging/rabbit/handlers/FileGenerationHandler";

/**
 * The consumer registry.
 */
export class ConsumerRegistry
{
    /**
     * Singleton instance of the ConsumerRegistry class.
     * @private
     */
    private static instance: ConsumerRegistry;

    /**
     * The handlers.
     * @private
     */
    private readonly handlers: Record<string, any>;

    /**
     * Constructor for the ConsumerRegistry class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
        this.handlers = {
            paymentCommand: PaymentCommandHandler.getInstance(channel),
            notificationCommand: NotificationCommandHandler.getInstance(channel),
            metricsCommand: MetricsCommandHandler.getInstance(channel),
            outscraperWebhookCommand: ReviewsCommandHandler.getInstance(channel),
            fileGenerationCommand: FileGenerationHandler.getInstance(channel)
        };
    }

    /**
     * Returns the singleton instance of ConsumerRegistry.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): ConsumerRegistry
    {
        if (!ConsumerRegistry.instance)
        {
            ConsumerRegistry.instance = new ConsumerRegistry(channel);
        }

        return ConsumerRegistry.instance;
    }

    /**
     * Returns the handler for the specified queue.
     *
     * @param queueName The queue name.
     */
    public getHandler(queueName: string): Consumer
    {
        return this.handlers[queueName];
    }

    /**
     * Returns the channel wrapper.
     */
    public getChannel(): ChannelWrapper
    {
        return this.channel;
    }
}
