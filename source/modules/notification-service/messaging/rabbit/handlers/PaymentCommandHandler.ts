import { EmailManager } from "@config/messaging/email/EmailManager";
import {
    Consumer
} from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Handler for payment command messages.
 */
export class PaymentCommandHandler implements Consumer
{
    /**
     * Singleton instance of the PaymentCommandHandler class.
     * @private
     */
    private static instance: PaymentCommandHandler;

    /**
     * Constructor for the PaymentCommandHandler class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
    }

    /**
     * Returns the singleton instance of PaymentCommandHandler.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): PaymentCommandHandler
    {
        if (!PaymentCommandHandler.instance)
        {
            PaymentCommandHandler.instance = new PaymentCommandHandler(channel);
        }

        return PaymentCommandHandler.instance;
    }

    /**
     * Handles a payment command message.
     *
     * @param message The message.
     */
    public async handle(message: Message): Promise<void>
    {
        const messageData: {} = StringFormatter.toJson(message?.content?.toString());

        if (!messageData)
        {
            this.channel.ack(message);

            return;
        }
        try
        {
            await EmailManager.getInstance().emailService.sendEmail(messageData);
            this.channel.ack(message);
        }
        catch (error)
        {
            logger.error(error.message);
            this.channel.nack(message);
        }
    }
}
