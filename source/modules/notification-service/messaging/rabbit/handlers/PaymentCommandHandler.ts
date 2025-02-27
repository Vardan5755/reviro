import { ValidationError } from "@errors/ValidationError";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    Consumer
} from "@modules/notification-service/messaging/rabbit/io/Consumer";
import {
    IBaseEvent,
    IBaseEventData
} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {
    MessageValidator
} from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import {
    StripeServiceImpl
} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { ValidationResult } from "joi";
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
        const messageData: IBaseEvent<IBaseEventData> = StringFormatter.toJson(message?.content?.toString()) as IBaseEvent<IBaseEventData>;

        if (!messageData)
        {
            this.channel.ack(message);

            return;
        }

        const validation: ValidationResult = MessageValidator.validateBaseEvent(messageData);

        if (validation.error)
        {
            logger.error(`PaymentCommandHandler: Invalid message data: eventName: ${validation.value.eventName}: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        switch (validation.value.eventName)
        {
            case Actions.CREATE_PAYMENT:
                await this.createPayment(messageData, message);
                break;
            case Actions.CREATE_STRIPE_CUSTOMER:
                await this.handleCreateStripeCustomer(messageData, message);
                break;
            case Actions.CREATE_LOCATION:
                await this.incrementSubscriptionQuantity(messageData, message);
                break;
            default:
                logger.warn(`Unknown action '${messageData.eventName}'. Acknowledging and discarding message.`);
                this.channel.ack(message);
                break;
        }
    }

    /**
     * Handles the creation of a Stripe customer.
     *
     * @param messageData The message data.
     * @param message The message.
     */
    private async handleCreateStripeCustomer(messageData: IBaseEvent<IBaseEventData>, message: Message): Promise<void>
    {
        const validation: ValidationResult = PaymentDataValidator.validateCreateCustomersRequestBody(messageData.eventData);

        if (validation.error)
        {
            logger.error(`PaymentCommandHandler: action: ${messageData.eventName}, Invalid message data: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        try
        {
            await StripeServiceImpl.getInstance().createStripeCustomers(validation.value);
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

    /**
     * Creates a payment.
     *
     * @param messageData The message data.
     * @param message The message.
     */
    private async createPayment(messageData: IBaseEvent<IBaseEventData>, message: Message): Promise<void>
    {
        const validation: ValidationResult = MessageValidator.validateCreatePayment(messageData.eventData);

        if (validation.error)
        {
            logger.error(`PaymentCommandHandler: action: ${messageData.eventName}, Invalid message data: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        try
        {
            await StripeServiceImpl.getInstance().createOrUpdateCompanySubscription(validation.value);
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

    /**
     * Increments the quantity of a subscription.
     *
     * @param messageData The message data.
     * @param message The message.
     */
    private async incrementSubscriptionQuantity(messageData: IBaseEvent<IBaseEventData>, message: Message): Promise<void>
    {
        const validation: ValidationResult = MessageValidator.validateIncrementSubscriptionQuantity(messageData.eventData);

        if (validation.error)
        {
            logger.error(`PaymentCommandHandler: action: ${messageData.eventName}, Invalid message data: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        const { company_id, increment_by } = validation.value;

        try
        {
            await StripeServiceImpl.getInstance().adjustLocationsMidSubscription(company_id, increment_by);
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
