import { ValidationError } from "@errors/ValidationError";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { ValidationResult } from "joi";
import pino from "pino";
import { GeneratorContext } from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import { MessageValidator } from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { TemplateDataValidator } from "@modules/location-service/services/template/validator/TemplateDataValidator";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { IBaseEvent } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { IGenerateMarketingMaterialsData } from "@modules/location-service/services/io/ITemplate";
import { GeneratedTemplate } from "@config/db/models/GeneratedTemplate";
import { Browser } from "puppeteer";
import { PdfUtils } from "@utils/pdf/PdfUtils";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";

const logger: pino.Logger = createLogger(module);

/**
 * Handler for notification command messages.
 */
export class FileGenerationHandler implements Consumer
{
    /**
     * Singleton instance of the FileGenerationHandler class.
     * @private
     */
    private static instance: FileGenerationHandler;

    /**
     * Constructor for the FileGenerationHandler class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
    }

    /**
     * Returns the singleton instance of FileGenerationHandler.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): FileGenerationHandler
    {
        if (!FileGenerationHandler.instance)
        {
            FileGenerationHandler.instance = new FileGenerationHandler(channel);
        }

        return FileGenerationHandler.instance;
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

        const validation: ValidationResult = MessageValidator.validateBaseEvent(messageData);

        if (validation.error)
        {
            logger.error(`FileGenerationHandler: Invalid message data: ${validation.error.message}`);
            this.channel.ack(message);

            return;
        }

        switch (validation.value.eventName)
        {
            case Actions.GENERATE_MARKETING_MATERIAL:
                await this.generateMarketingMaterials(validation.value, message);
                break;
            default:
                logger.warn(`FileGenerationHandler: Not supported action: ${validation.value.eventName}`);
                this.channel.ack(message);
                break;
        }
    }

    /**
     * Generates marketing materials.
     *
     * @param messageData The message data.
     * @param message The message.
     */
    private async generateMarketingMaterials(messageData: IBaseEvent<IGenerateMarketingMaterialsData[]>, message: Message)
    {
        const eventDataValidation: ValidationResult = TemplateDataValidator.validateGenerateTemplateMessageBody(messageData.eventData);

        if (eventDataValidation.error)
        {
            logger.error(`FileGenerationHandler: Invalid event data: ${eventDataValidation.error.message}`);
            this.channel.ack(message);

            return;
        }
        const { location_id, templates } = eventDataValidation.value as IGenerateMarketingMaterialsData;

        let browser: Browser | undefined;
        const generatedTemplatesToInsert: Partial<GeneratedTemplate>[] = [];

        try
        {
            browser = await PdfUtils.launchBrowser();

            for (const templateData of templates)
            {
                const { template, fileName, qrCodeContent, qrFileName } = templateData;

                try
                {
                    await GeneratorContext.getInstance().generateTemplate(
                        template,
                        fileName,
                        qrCodeContent,
                        qrFileName,
                        browser
                    );

                    generatedTemplatesToInsert.push({
                        location_id,
                        template_id: template.template_id,
                        qr_code: qrCodeContent,
                        locale: template.locale,
                        generated_path: `/templates/${fileName}.${template.export_format}`
                    });
                }
                catch (error)
                {
                    logger.error(`Error generating template for location ${location_id} and template ${template.template_id}: ${error.message}`);

                    if (!(error instanceof ValidationError))
                    {
                        throw error;
                    }
                }
            }

            if (generatedTemplatesToInsert.length > 0)
            {
                await GeneratedTemplate.bulkCreate(generatedTemplatesToInsert);
            }

            this.channel.ack(message);

            SocketManager.getInstance().broadcast(SocketEvents.TEMPLATE_GENERATION, {
                is_generation_finished: true
            });

            await RedisCacheUtils.getInstance().invalidateCacheByPrefixes(`template_generation:location:${location_id}:template:`);
        }
        catch (error)
        {
            logger.error(`Error processing marketing materials batch: ${error.message}`);
            this.channel.nack(message);
        }
        finally
        {
            if (browser)
            {
                await browser.close();
            }
        }
    }
}
