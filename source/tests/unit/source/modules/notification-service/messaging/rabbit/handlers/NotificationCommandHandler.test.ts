import {
    NotificationCommandHandler
} from "@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { EmailDataValidator } from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
import { EmailManager } from "@config/messaging/email/EmailManager";
import { Constants } from "@common/io/Constants";
import {StringFormatter} from "../../../../../../../../utils/formatter/string/StringFormatter";

jest.mock("@utils/cache/RedisCacheUtils");
jest.mock("@config/messaging/email/EmailManager");
jest.mock("@modules/notification-service/messaging/email/validator/EmailDataValidator");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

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

describe("NotificationCommandHandler", (): void =>
{
    let channel: jest.Mocked<ChannelWrapper>;
    let handler: NotificationCommandHandler;
    let message: jest.Mocked<Message>;
    const mockExists = jest.fn();
    const mockPut = jest.fn();
    const mockSendEmail = jest.fn();
    const mockValidateSendEmailBody = jest.fn();

    beforeEach((): void =>
    {
        channel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;

        handler = NotificationCommandHandler.getInstance(channel);
        message = {
            content: { toString: jest.fn((): string => JSON.stringify({ data: { messageId: "1234" } })) }
        } as unknown as Message;

        RedisCacheUtils.getInstance = jest.fn().mockReturnValue({
            exists: mockExists,
            put: mockPut
        });

        EmailDataValidator.validateSendEmailBody = mockValidateSendEmailBody;
        EmailManager.getInstance = jest.fn().mockReturnValue({
            emailService: {
                sendEmail: mockSendEmail
            }
        });

        jest.clearAllMocks();
        jest.resetModules();
    });

    afterEach((): void =>
    {
        NotificationCommandHandler["instance"] = null;
    });

    describe("handle", (): void =>
    {
        it("should acknowledge the message if data is invalid", async (): Promise<void> =>
        {
            mockValidateSendEmailBody.mockReturnValue({ error: { message: "Invalid data" }, value: undefined });

            await handler.handle(message);

            expect(channel.ack).toHaveBeenCalledWith(message);
            expect(mockValidateSendEmailBody).toHaveBeenCalledWith(expect.any(Object));
            expect(mockSendEmail).not.toHaveBeenCalled();
        });

        it("should send an email and store the message in cache if not processed", async (): Promise<void> =>
        {
            mockValidateSendEmailBody.mockReturnValue({
                error: null,
                value: { data: { messageId: "1234" } }
            });
            mockExists.mockResolvedValue(false);

            await handler.handle(message);

            expect(mockSendEmail).toHaveBeenCalledWith({
                data: { messageId: "1234" }
            });
            expect(mockPut).toHaveBeenCalledWith("processed:1234", "1", Constants.DAY_IN_HOURS);
            expect(channel.ack).toHaveBeenCalled();
        });

        it("should nack the message when an error is thrown during processing", async (): Promise<void> =>
        {
            const errorMessage = "Email service failed";
            EmailManager.getInstance().emailService.sendEmail = jest.fn().mockRejectedValue(new Error(errorMessage));

            EmailDataValidator.validateSendEmailBody = jest.fn().mockReturnValue({
                value: { data: { messageId: "123" } }
            });

            await handler.handle(message);

            expect(channel.nack).toHaveBeenCalled();
        });

        it("should acknowledge the message if the message has already been processed", async (): Promise<void> =>
        {
            mockValidateSendEmailBody.mockReturnValue({
                error: null,
                value: { data: { messageId: "1234" } }
            });
            mockExists.mockResolvedValue(true);

            await handler.handle(message);

            expect(mockSendEmail).not.toHaveBeenCalled();
            expect(mockPut).not.toHaveBeenCalled();
            expect(channel.ack).toHaveBeenCalledWith(message);
        });

        it("should acknowledge the message if messageData is null", async (): Promise<void> => {
            jest.spyOn(StringFormatter, "toJson").mockReturnValue(null);

            await handler.handle(message);

            expect(channel.ack).toHaveBeenCalledWith(message);

            expect(mockValidateSendEmailBody).not.toHaveBeenCalled();
            expect(mockSendEmail).not.toHaveBeenCalled();
            expect(mockPut).not.toHaveBeenCalled();
        });
    });

    describe("getInstance", (): void =>
    {
        it("should create a singleton instance", (): void =>
        {
            const instance1: NotificationCommandHandler = NotificationCommandHandler.getInstance(channel);
            const instance2: NotificationCommandHandler = NotificationCommandHandler.getInstance(channel);
            expect(instance1).toBe(instance2);
        });
    });
});
