import { EmailManager } from "@config/messaging/email/EmailManager";
import { ValidationError } from "@errors/ValidationError";
import {
    EmailDataValidator
} from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
import {
    Consumer
} from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { ValidationResult } from "joi";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Handler for notification command messages.
 */
export class NotificationCommandHandler implements Consumer
{
    /**
     * Singleton instance of the NotificationCommandHandler class.
     * @private
     */
    private static instance: NotificationCommandHandler;

    /**
     * Constructor for the NotificationCommandHandler class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
    }

    /**
     * Returns the singleton instance of NotificationCommandHandler.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): NotificationCommandHandler
    {
        if (!NotificationCommandHandler.instance)
        {
            NotificationCommandHandler.instance = new NotificationCommandHandler(channel);
        }

        return NotificationCommandHandler.instance;
    }

    /**
     * Handles a notification command message.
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

        const validation: ValidationResult = EmailDataValidator.validateSendEmailBody(messageData);

        if (validation.error)
        {
            logger.error("NotificationCommandHandler: Invalid message data:", validation.error.message);
            this.channel.ack(message);

            return;
        }

        try
        {
            await EmailManager.getInstance().emailService.sendEmail(validation.value);

            this.channel.ack(message);
        }
        catch (error)
        {
            logger.error(error.message);

            if (error instanceof ValidationError)
            {
                this.channel.ack(message);

                return;
            }

            this.channel.nack(message);
        }
    }
}
