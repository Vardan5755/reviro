import { Constants } from "@common/io/Constants";
import { EmailManager } from "@config/messaging/email/EmailManager";
import {
    EmailDataValidator
} from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
import {
    Consumer
} from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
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
            const cacheUtils: RedisCacheUtils = RedisCacheUtils.getInstance();
            const messageId: string = validation.value.data.messageId;
            const isProcessed: boolean = await cacheUtils.exists(`processed:${messageId}`);

            if (isProcessed)
            {
                logger.info(validation.value, `Message ${messageId} already processed. Skipping.`);
                this.channel.ack(message);

                return;
            }

            await EmailManager.getInstance().emailService.sendEmail(validation.value);

            await cacheUtils.put(`processed:${messageId}`, "1", Constants.DAY_IN_HOURS);

            this.channel.ack(message);
        }
        catch (error)
        {
            logger.error(error.message);
            this.channel.nack(message);
        }
    }
}
