import {FileGenerationHandler} from "@modules/notification-service/messaging/rabbit/handlers/FileGenerationHandler";
import {Actions} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {ValidationError} from "@errors/ValidationError";
import {ChannelWrapper} from "amqp-connection-manager";
import {Message} from "amqplib";
import {GeneratorContext} from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import {GeneratedTemplate} from "@config/db/models/GeneratedTemplate";
import {PdfUtils} from "@utils/pdf/PdfUtils";
import {SocketManager} from "@config/messaging/socket/SocketManager";
import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";
import {MessageValidator} from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import {TemplateDataValidator} from "@modules/location-service/services/template/validator/TemplateDataValidator";
import {StringFormatter} from "@utils/formatter/string/StringFormatter";

jest.mock("@utils/logger/Log", () => ({
    createLogger: () => ({
        error: jest.fn(),
        warn: jest.fn()
    })
}));
jest.mock("@utils/pdf/PdfUtils");
jest.mock("@modules/location-service/services/template/generator/impl/GeneratorContext");
jest.mock("@modules/notification-service/messaging/rabbit/validator/MessageValidator");
jest.mock("@modules/location-service/services/template/validator/TemplateDataValidator");
jest.mock("@utils/formatter/string/StringFormatter");
jest.mock("@config/db/models/GeneratedTemplate");
jest.mock("@config/messaging/socket/SocketManager");
jest.mock("@utils/cache/RedisCacheUtils");

describe("FileGenerationHandler", (): void => {
    let channel: jest.Mocked<ChannelWrapper>;
    let message: Message;
    let handler: FileGenerationHandler;
    const browserClose = jest.fn();
    const validEventData = {
        location_id: "loc-123",
        templates: [{
            template: {template_id: "tpl-1", locale: "en", export_format: "pdf"},
            fileName: "file",
            qrCodeContent: "qr",
            qrFileName: "qrfile"
        }]
    };

    beforeEach((): void => {
        channel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as unknown as jest.Mocked<ChannelWrapper>;

        message = {
            content: Buffer.from(JSON.stringify({}))
        } as Message;

        handler = FileGenerationHandler.getInstance(channel);
    });

    afterEach((): void => {
        jest.resetAllMocks();

        (FileGenerationHandler as any).instance = null;
    });

    it("should return same instance (singleton)", (): void => {
        const instance1: FileGenerationHandler = FileGenerationHandler.getInstance(channel);
        const instance2: FileGenerationHandler = FileGenerationHandler.getInstance(channel);
        expect(instance1).toBe(instance2);
    });

    it("should ack message if message data is invalid JSON", async (): Promise<void> => {
        (StringFormatter.toJson as jest.Mock).mockReturnValue(null);

        await handler.handle(message);

        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it("should ack message if base event is invalid", async (): Promise<void> => {
        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({error: new Error("Invalid"), value: {}});

        await handler.handle(message);

        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it("should warn and ack message for unsupported action", async (): Promise<void> => {
        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({
            error: null,
            value: {eventName: "UNKNOWN_ACTION"}
        });

        await handler.handle(message);

        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it("should ack message on invalid event data for marketing materials", async (): Promise<void> => {
        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({
            error: null,
            value: {
                eventName: Actions.GENERATE_MARKETING_MATERIAL,
                eventData: {}
            }
        });

        (TemplateDataValidator.validateGenerateTemplateMessageBody as jest.Mock).mockReturnValue({
            error: new Error("Invalid event data")
        });

        await handler.handle(message);

        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it("should handle template generation with valid data", async (): Promise<void> => {
        const generateTemplate = jest.fn();

        (PdfUtils.launchBrowser as jest.Mock).mockResolvedValue({close: browserClose});
        (GeneratorContext.getInstance as jest.Mock).mockReturnValue({generateTemplate});

        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({
            error: null,
            value: {
                eventName: Actions.GENERATE_MARKETING_MATERIAL,
                eventData: validEventData
            }
        });

        (TemplateDataValidator.validateGenerateTemplateMessageBody as jest.Mock).mockReturnValue({
            error: null,
            value: validEventData
        });

        (GeneratedTemplate.bulkCreate as jest.Mock).mockResolvedValue(undefined);
        (SocketManager.getInstance as jest.Mock).mockReturnValue({broadcast: jest.fn()});
        (RedisCacheUtils.getInstance as jest.Mock).mockReturnValue({invalidateCacheByPrefix: jest.fn()});

        await handler.handle(message);

        expect(generateTemplate).toHaveBeenCalled();
        expect(GeneratedTemplate.bulkCreate).toHaveBeenCalledWith(expect.any(Array));
        expect(channel.ack).toHaveBeenCalledWith(message);
        expect(browserClose).toHaveBeenCalled();
    });

    it("should handle ValidationError during template generation", async () => {
        (PdfUtils.launchBrowser as jest.Mock).mockResolvedValue({close: browserClose});
        (GeneratorContext.getInstance as jest.Mock).mockReturnValue({
            generateTemplate: jest.fn().mockRejectedValue(new ValidationError("fail", "Error"))
        });

        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({
            error: null,
            value: {
                eventName: Actions.GENERATE_MARKETING_MATERIAL,
                eventData: validEventData
            }
        });

        (TemplateDataValidator.validateGenerateTemplateMessageBody as jest.Mock).mockReturnValue({
            error: null,
            value: validEventData
        });

        await handler.handle(message);

        expect(channel.ack).toHaveBeenCalledWith(message);
        expect(browserClose).toHaveBeenCalled();
    });

    it("should nack message and close browser if error is thrown", async (): Promise<void> => {
        (PdfUtils.launchBrowser as jest.Mock).mockResolvedValue({close: browserClose});

        (GeneratorContext.getInstance as jest.Mock).mockReturnValue({
            generateTemplate: jest.fn().mockRejectedValue(new Error("unexpected"))
        });

        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
        (MessageValidator.validateBaseEvent as jest.Mock).mockReturnValue({
            error: null,
            value: {
                eventName: Actions.GENERATE_MARKETING_MATERIAL,
                eventData: validEventData
            }
        });

        (TemplateDataValidator.validateGenerateTemplateMessageBody as jest.Mock).mockReturnValue({
            error: null,
            value: validEventData
        });

        await handler.handle(message);

        expect(channel.nack).toHaveBeenCalledWith(message);
        expect(browserClose).toHaveBeenCalled();
    });
});
