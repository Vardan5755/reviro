import { PaymentCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler";
import { Message } from "amqplib";
import { ChannelWrapper } from "amqp-connection-manager";
import { MessageValidator } from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";

jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl", () => ({
    StripeServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            createCustomerSubscriptions: jest.fn()
        })
    }
}));

jest.mock("@config/db/PostgresManager", () =>
{
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn()
                }
            })
        }
    };
});

jest.mock("@utils/formatter/string/StringFormatter", () => ({
    StringFormatter: {
        toJson: jest.fn((input: string): any =>
        {
            try
            {
                return JSON.parse(input);
            }
            catch
            {
                return null;
            }
        })
    }
}));

jest.mock("amqplib", () => ({
    connect: jest.fn().mockResolvedValue({
        createChannel: jest.fn().mockResolvedValue({
            assertQueue: jest.fn(),
            sendToQueue: jest.fn(),
            ack: jest.fn(),
            nack: jest.fn(),
            close: jest.fn()
        })
    })
}));

jest.mock("@modules/notification-service/messaging/rabbit/validator/MessageValidator");

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const message = {
    fields: {
        routingKey: "test",
        deliveryTag: 0,
        redelivered: false,
        exchange: ""
    },
    properties: {
        contentType: undefined,
        contentEncoding: undefined,
        headers: undefined,
        deliveryMode: undefined,
        priority: undefined,
        correlationId: undefined,
        replyTo: undefined,
        expiration: undefined,
        messageId: undefined,
        timestamp: undefined,
        type: undefined,
        userId: undefined,
        appId: undefined,
        clusterId: undefined
    }
};

describe("PaymentCommandHandler", (): void =>
{
    let mockChannel: jest.Mocked<ChannelWrapper>;
    let handler: PaymentCommandHandler;

    beforeEach((): void =>
    {
        mockChannel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;
        jest.clearAllMocks();
        handler = PaymentCommandHandler.getInstance(mockChannel);
    });

    afterEach((): void =>
    {
        PaymentCommandHandler["instance"] = null;
    });

    it("should ack the message if the message is falsy", async (): Promise<void> =>
    {
        const mockMessage = null;
        await handler.handle(mockMessage);
        expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
        expect(mockChannel.nack).not.toHaveBeenCalled();
    });

    it("should nack the message if validation fails", async (): Promise<void> =>
    {
        const mockValidationError = { error: { message: "Invalid data" }, value: [] };
        (MessageValidator.validateCreatePayment as jest.Mock).mockReturnValue(mockValidationError);

        const mockMessage = {
            content: {
                toString: jest.fn().mockReturnValue(JSON.stringify([
                    {
                        location_id: "123",
                        sentiment: "GOOD",
                        rating: 5
                    }
                ]))
            }
        } as any;

        await handler.handle(mockMessage);

        expect(mockChannel.ack).toHaveBeenCalled();
    });

    it("should handle a valid message and commit the transaction", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"location_id\": \"123\", \"company_id\": \"456\", \"review\": \"test\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [{ location_id: "123", company_id: "456" }]
        };

        MessageValidator.validateCreatePayment = jest.fn().mockReturnValue(mockValidatedData);

        const createCustomerSubscriptions = jest.fn().mockResolvedValueOnce(undefined);
        StripeServiceImpl.getInstance().createCustomerSubscriptions = createCustomerSubscriptions;

        const handler: PaymentCommandHandler = PaymentCommandHandler.getInstance(mockChannel);

        await handler.handle(mockMessage);

        expect(StringFormatter.toJson).toHaveBeenCalledWith(mockMessage.content.toString());
        expect(MessageValidator.validateCreatePayment).toHaveBeenCalledWith({
            location_id: "123",
            company_id: "456",
            review: "test"
        });
        expect(createCustomerSubscriptions).toHaveBeenCalledWith(mockValidatedData.value);
        expect(mockChannel.ack).toHaveBeenCalled();
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const anotherHandler: PaymentCommandHandler = PaymentCommandHandler.getInstance(mockChannel);
        expect(handler).toBe(anotherHandler);
    });

    it("should nack the message if payment creation fails", async (): Promise<void> =>
    {
        const message = { content: { toString: (): string => "{\"test\": \"valid\"}" } } as Message;
        const validation: ValidationResult = { error: null, value: { test: "valid" } };

        const validateCreatePaymentSpy = jest.spyOn(MessageValidator, "validateCreatePayment")
            .mockReturnValue(validation);

        const createCustomerSubscriptions = jest.fn().mockRejectedValueOnce(new Error("Payment creation failed"));
        StripeServiceImpl.getInstance().createCustomerSubscriptions = createCustomerSubscriptions;

        await handler.handle(message);

        expect(validateCreatePaymentSpy).toHaveBeenCalled();

        expect(createCustomerSubscriptions).toHaveBeenCalledWith(validation.value);

        expect(mockChannel.nack).toHaveBeenCalledWith(message);
    });
});
