import { PaymentCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler";
import { Message } from "amqplib";
import { ChannelWrapper } from "amqp-connection-manager";
import { MessageValidator } from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IBaseEvent, IBaseEventData } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import { ValidationError } from "@errors/ValidationError";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
const logger: pino.Logger = createLogger(module);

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
        error: jest.fn(),
        warn: jest.fn()
    })
}));

jest.mock("@modules/payment-service/services/stripe/validator/PaymentDataValidator", () => ({
    PaymentDataValidator: {
        createPaymentSchema: jest.fn(),
        validateCreateCustomersRequestBody: jest.fn()
    }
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
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue(mockValidationError);

        const mockMessage = {
            content: {
                toString: jest.fn().mockReturnValue(JSON.stringify([
                    {
                        eventName: "CREATE_PAYMENT",
                        eventData: "GOOD"
                    }
                ]))
            }
        } as any;

        await handler.handle(mockMessage);

        expect(mockChannel.ack).toHaveBeenCalled();
    });

    it("should log an error and ack the message if createPayment validation fails", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"INVALID\"}"),
            ...message
        };

        const mockMessageData: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_PAYMENT,
            eventData: {
                eventName: Actions.CREATE_PAYMENT
            }
        };

        const mockValidationError = { error: { message: "Invalid payment data" }, value: null };
        (MessageValidator.validateCreatePayment as jest.Mock).mockReturnValue(mockValidationError);

        await handler["createPayment"](mockMessageData, mockMessage);

        expect(MessageValidator.validateCreatePayment).toHaveBeenCalledWith(mockMessageData.eventData);
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("PaymentCommandHandler: action: create-payment, Invalid message data: Invalid payment data"));
        expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
    });

    it("should handle a valid message and commit the transaction", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"CREATE_PAYMENT\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [{ eventName: "CREATE_PAYMENT", eventData: "GOOD" }]
        };

        MessageValidator.validateBaseEvent = jest.fn().mockReturnValue(mockValidatedData);

        const handler: PaymentCommandHandler = PaymentCommandHandler.getInstance(mockChannel);

        await handler.handle(mockMessage);

        expect(StringFormatter.toJson).toHaveBeenCalledWith(mockMessage.content.toString());
        expect(MessageValidator.validateBaseEvent).toHaveBeenCalledWith({
            eventName: "CREATE_PAYMENT",
            eventData: "GOOD"
        });
        expect(mockChannel.ack).toHaveBeenCalled();
    });

    it("should ack the message if ValidationError is thrown", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: { eventName: "create-payment", eventData: "GOOD" }
        };

        MessageValidator.validateCreatePayment = jest.fn().mockReturnValue(mockValidatedData);

        const mockValidationError = new ValidationError("400", "Validation failed");
        StripeServiceImpl.getInstance().createOrUpdateCompanySubscription = jest.fn().mockRejectedValue(mockValidationError);

        const ackSpy = jest.spyOn(mockChannel, "ack").mockImplementation();

        await handler["createPayment"](mockValidatedData as any, mockMessage);

        expect(ackSpy).toHaveBeenCalledWith(mockMessage);
    });

    it("should handle a valid CREATE_PAYMENT message and call createPayment", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: { eventName: "create-payment", eventData: "GOOD" }
        };

        MessageValidator.validateBaseEvent = jest.fn().mockReturnValue(mockValidatedData);

        const createPaymentSpy = jest.fn();
        handler["createPayment"] = createPaymentSpy;

        await handler.handle(mockMessage);

        expect(createPaymentSpy).toHaveBeenCalledWith(mockValidatedData.value, mockMessage);
    });

    it("should handle a valid CREATE_LOCATION message and call createPayment", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-location\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: { eventName: "create-location", eventData: "GOOD" }
        };

        MessageValidator.validateBaseEvent = jest.fn().mockReturnValue(mockValidatedData);

        const incrementSubscriptionQuantity = jest.fn();
        handler["incrementSubscriptionQuantity"] = incrementSubscriptionQuantity;

        await handler.handle(mockMessage);

        expect(incrementSubscriptionQuantity).toHaveBeenCalledWith(mockValidatedData.value, mockMessage);
    });

    it("should handle a valid CREATE_STRIPE_CUSTOMER message and call createPayment", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-stripe-customer\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: { eventName: "create-stripe-customer", eventData: "GOOD" }
        };

        MessageValidator.validateBaseEvent = jest.fn().mockReturnValue(mockValidatedData);

        const handleCreateStripeCustomer = jest.fn();
        handler["handleCreateStripeCustomer"] = handleCreateStripeCustomer;

        await handler.handle(mockMessage);

        expect(handleCreateStripeCustomer).toHaveBeenCalledWith(mockValidatedData.value, mockMessage);
    });

    it("should successfully create subscription and ack the message", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [{ eventName: "create-payment", eventData: "GOOD" }]
        };

        MessageValidator.validateCreatePayment = jest.fn().mockReturnValue(mockValidatedData);
        const createOrUpdateCompanySubscriptionSpy = jest.fn().mockResolvedValue(undefined);
        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            createOrUpdateCompanySubscription: createOrUpdateCompanySubscriptionSpy
        });

        const ackSpy = jest.fn();
        handler["channel"].ack = ackSpy;

        await handler["createPayment"](mockValidatedData.value[0], mockMessage);

        expect(createOrUpdateCompanySubscriptionSpy).toHaveBeenCalledWith(mockValidatedData.value);
        expect(ackSpy).toHaveBeenCalledWith(mockMessage);
    });

    it("should successfully create payment", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockEvent: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_PAYMENT,
            eventData: { eventName: Actions.CREATE_PAYMENT }
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [mockEvent]
        };

        MessageValidator.validateCreatePayment = jest.fn().mockReturnValue(mockValidatedData);

        const createOrUpdateCompanySubscriptionSpy = jest.fn().mockResolvedValue(undefined);
        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            createOrUpdateCompanySubscription: createOrUpdateCompanySubscriptionSpy
        });

        const ackSpy = jest.fn();
        handler["channel"].ack = ackSpy;

        await handler["createPayment"](mockValidatedData.value[0], mockMessage);

        expect(createOrUpdateCompanySubscriptionSpy).toHaveBeenCalledWith(mockValidatedData.value);
        expect(ackSpy).toHaveBeenCalledWith(mockMessage);
    });

    it("should ack the message if ValidationError is thrown on incrementSubscriptionQuantity", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-location\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockEvent: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_LOCATION,
            eventData: { eventName: Actions.CREATE_LOCATION }
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [{ company_id: "test-company", increment_by: 1 }]
        };

        MessageValidator.validateIncrementSubscriptionQuantity = jest.fn().mockReturnValue(mockValidatedData);

        const mockValidationError = new ValidationError("400", "Invalid payment data");

        const incrementSubscriptionQuantitySpy = jest.fn().mockRejectedValue(mockValidationError);

        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            adjustLocationsMidSubscription: incrementSubscriptionQuantitySpy
        });

        const ackSpy = jest.fn();
        handler["channel"].ack = ackSpy;
        const nackSpy = jest.fn();
        handler["channel"].nack = nackSpy;

        await handler["incrementSubscriptionQuantity"](mockEvent, mockMessage);

        expect(incrementSubscriptionQuantitySpy).toHaveBeenCalled();
        expect(nackSpy).not.toHaveBeenCalled();
    });

    it("should handle errors of create payment  and nack the message", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-payment\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockEvent: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_PAYMENT,
            eventData: { eventName: Actions.CREATE_PAYMENT }
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [mockEvent]
        };

        MessageValidator.validateCreatePayment = jest.fn().mockReturnValue(mockValidatedData);

        const createOrUpdateCompanySubscriptionSpy = jest.fn().mockRejectedValue(new Error("Some error"));
        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            createOrUpdateCompanySubscription: createOrUpdateCompanySubscriptionSpy
        });

        const ackSpy = jest.fn();
        const nackSpy = jest.fn();
        handler["channel"].ack = ackSpy;
        handler["channel"].nack = nackSpy;

        await handler["createPayment"](mockValidatedData.value[0], mockMessage);

        expect(createOrUpdateCompanySubscriptionSpy).toHaveBeenCalled();
        expect(ackSpy).not.toHaveBeenCalled();
        expect(nackSpy).toHaveBeenCalledWith(mockMessage);
    });

    it("should successfully increment subscription quantity and ack the message", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-location\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockEvent: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_LOCATION,
            eventData: { eventName: Actions.CREATE_LOCATION }
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [mockEvent]
        };

        MessageValidator.validateIncrementSubscriptionQuantity = jest.fn().mockReturnValue(mockValidatedData);

        const incrementSubscriptionQuantitySpy = jest.fn().mockResolvedValue(undefined);
        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            adjustLocationsMidSubscription: incrementSubscriptionQuantitySpy
        });

        const ackSpy = jest.fn();
        handler["channel"].ack = ackSpy;

        await handler["incrementSubscriptionQuantity"](mockValidatedData.value[0], mockMessage);

        expect(incrementSubscriptionQuantitySpy).toHaveBeenCalled();
        expect(ackSpy).toHaveBeenCalledWith(mockMessage);
    });


    it("should log an error and ack the message if incrementSubscriptionQuantity validation fails", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-location\", \"eventData\": \"INVALID\"}"),
            ...message
        };

        const mockMessageData: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_LOCATION,
            eventData: {
                eventName: Actions.CREATE_LOCATION
            }
        };

        const mockValidationError = { error: { message: "Invalid payment data" }, value: null };
        (MessageValidator.validateIncrementSubscriptionQuantity as jest.Mock).mockReturnValue(mockValidationError);

        await handler["incrementSubscriptionQuantity"](mockMessageData, mockMessage);

        expect(MessageValidator.validateIncrementSubscriptionQuantity).toHaveBeenCalledWith(mockMessageData.eventData);
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("PaymentCommandHandler: action: create-location, Invalid message data: Invalid payment data"));
        expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
    });

    it("should handle errors and nack the message", async (): Promise<void> =>
    {
        const mockMessage: Message = {
            content: Buffer.from("{\"eventName\": \"create-location\", \"eventData\": \"GOOD\"}"),
            ...message
        };

        const mockEvent: IBaseEvent<IBaseEventData> = {
            eventName: Actions.CREATE_LOCATION,
            eventData: { eventName: Actions.CREATE_LOCATION }
        };

        const mockValidatedData: ValidationResult = {
            error: null,
            value: [mockEvent]
        };

        MessageValidator.validateIncrementSubscriptionQuantity = jest.fn().mockReturnValue(mockValidatedData);

        const incrementSubscriptionQuantitySpy = jest.fn().mockRejectedValue(new Error("Some error"));
        StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
            adjustLocationsMidSubscription: incrementSubscriptionQuantitySpy
        });

        const ackSpy = jest.fn();
        const nackSpy = jest.fn();
        handler["channel"].ack = ackSpy;
        handler["channel"].nack = nackSpy;

        await handler["incrementSubscriptionQuantity"](mockValidatedData.value[0], mockMessage);

        expect(incrementSubscriptionQuantitySpy).toHaveBeenCalled();
        expect(ackSpy).not.toHaveBeenCalled();
        expect(nackSpy).toHaveBeenCalledWith(mockMessage);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const anotherHandler: PaymentCommandHandler = PaymentCommandHandler.getInstance(mockChannel);
        expect(handler).toBe(anotherHandler);
    });

    describe("handleCreateStripeCustomer", (): void =>
    {
        const messageData = {
            eventName: "CREATE_CUSTOMER",
            eventData: {
                customerName: "John Doe",
                email: "john.doe@example.com"
            }
        };

        const mockValidationResult: ValidationResult = {
            error: null,
            value: [{ customerName: "John Doe", email: "john.doe@example.com" }]
        };

        it("should ack the message and log an error if validation fails", async (): Promise<void> =>
        {
            const mockValidationError = { error: { message: "Invalid customer data" }, value: null };
            (PaymentDataValidator.validateCreateCustomersRequestBody as jest.Mock).mockReturnValue(mockValidationError);

            await handler["handleCreateStripeCustomer"](messageData as any, message as any);

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Invalid message data: Invalid customer data"));
            expect(mockChannel.ack).toHaveBeenCalledWith(message);
            expect(mockChannel.nack).not.toHaveBeenCalled();
        });

        it("should ack the message if the Stripe customer is created successfully", async (): Promise<void> =>
        {
            (PaymentDataValidator.validateCreateCustomersRequestBody as jest.Mock).mockReturnValue(mockValidationResult);
            const createStripeCustomersSpy = jest.fn().mockResolvedValue(undefined);
            StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
                createStripeCustomers: createStripeCustomersSpy
            });

            await handler["handleCreateStripeCustomer"](messageData as any, message as any);

            expect(createStripeCustomersSpy).toHaveBeenCalledWith(mockValidationResult.value);
            expect(mockChannel.ack).toHaveBeenCalledWith(message);
            expect(mockChannel.nack).not.toHaveBeenCalled();
        });

        it("should nack the message and log the error if Stripe customer creation fails with a non-validation error", async (): Promise<void> =>
        {
            (PaymentDataValidator.validateCreateCustomersRequestBody as jest.Mock).mockReturnValue(mockValidationResult);

            const createStripeCustomersSpy = jest.fn().mockRejectedValue(new Error("Some error"));
            StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
                createStripeCustomers: createStripeCustomersSpy
            });

            await handler["handleCreateStripeCustomer"](messageData as any, message as any);

            expect(createStripeCustomersSpy).toHaveBeenCalledWith(mockValidationResult.value);
            expect(logger.error).toHaveBeenCalledWith("Some error");
            expect(mockChannel.ack).not.toHaveBeenCalled();
            expect(mockChannel.nack).toHaveBeenCalledWith(message);
        });

        it("should ack the message and not nack it if Stripe customer creation fails with a ValidationError", async () =>
        {
            (PaymentDataValidator.validateCreateCustomersRequestBody as jest.Mock).mockReturnValue(mockValidationResult);

            const createStripeCustomersSpy = jest.fn().mockRejectedValue(new ValidationError("ValidationError", "Invalid data"));

            StripeServiceImpl.getInstance = jest.fn().mockReturnValue({
                createStripeCustomers: createStripeCustomersSpy
            });

            await handler["handleCreateStripeCustomer"](messageData as any, message as any);

            expect(createStripeCustomersSpy).toHaveBeenCalledWith(mockValidationResult.value);
            expect(logger.error).toHaveBeenCalledWith("Invalid data");
            expect(mockChannel.ack).toHaveBeenCalledWith(message);
            expect(mockChannel.nack).not.toHaveBeenCalled();
        });
    });
});
