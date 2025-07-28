import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import { CertificateContentMappings, SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { SendgridDataValidator } from "@config/messaging/email/validator/SendgridDataValidator";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import SendgridClient, { MailDataRequired } from "@sendgrid/mail";
import { DateFormatter } from "@utils/date/DateFormatter";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { PdfUtils } from "@utils/pdf/PdfUtils";
import { HandlebarsUtils } from "@utils/rendering/HandlebarsUtils";
import dotenv from "dotenv";
import fsExtra from "fs-extra";
import { ValidationResult } from "joi";
import pino from "pino";
import { SupportedLocale } from "@common/io/enum/Language";
import {AuthConstants} from "@modules/auth-service/controllers/io/AuthConstants";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * SendGrid email provider.
 */
export class SendGridProvider implements IEmailProvider
{
    /**
     * The singleton instance of `SendGridProvider`.
     *
     * @private
     */
    private static instance: SendGridProvider;

    /**
     * Constructs a new SendGridProvider instance.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SendGridProvider.getInstance() instead of new.");
        }

        SendgridClient.setApiKey(process.env.SENDGRID_API_KEY);
    }

    /**
     * Returns the singleton instance of SendGridProvider.
     *
     * @returns The singleton instance of SendGridProvider.
     */
    public static getInstance(): SendGridProvider
    {
        if (!SendGridProvider.instance)
        {
            SendGridProvider.instance = new SendGridProvider(Enforce);
        }

        return SendGridProvider.instance;
    }

    /**
     * Sends an email using SendGrid.
     *
     * @param body Email body.
     */
    public async sendEmail(body: {}): Promise<void>
    {
        const validation: ValidationResult = SendgridDataValidator.validateBaseEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        // @ts-ignore
        const { from, to, subject, data } = validation.value;

        const emailBody: MailDataRequired = {
            from,
            to,
            // TODO: communicate if the subject should be set from here dynamically or from sendgrid directly
            // subject: subject ? subject : SendGridTemplates[data.action].subject,
            templateId: SendGridTemplates[data.action].templateId,
            trackingSettings: {
                clickTracking: {
                    enable: false,
                    enableText: false
                }
            }
        };

        switch (data.action)
        {
            case Actions.ONBOARD_CUSTOMER:
            case Actions.CUSTOMER_SIGN_UP:
            case Actions.FORGOT_PASSWORD:
            case Actions.ONBOARD_USER:
                await this.handleCustomerPasswordFlow(data, emailBody);
                break;
            case Actions.SEND_CERTIFICATE:
                await this.handleSendCertificate(data, emailBody);
                break;
            case Actions.SEND_ORDER_FILES_EMAIL:
                await this.handleSendOrderFilesEmail(data, emailBody);
                break;
            default:
                logger.warn(`Not supported action: ${data.action}`);
                break;
        }

        try
        {
            await SendgridClient.send(emailBody);
        }
        catch (error)
        {
            const errMessage: string = `Failed to send email with error: ${error.response?.body?.errors[0]?.message || error.message}`;
            logger.error(errMessage);
            throw new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, errMessage);
        }
    }

    /**
     * Handles sending an onboarding email.
     *
     * @param data - The data to validate.
     * @param emailBody - The email body.
     */
    private async handleCustomerPasswordFlow(data: {}, emailBody: MailDataRequired): Promise<void>
    {
        const validation: ValidationResult = SendgridDataValidator.validateSendOnboardingEmailBody(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const {
            access_token,
            first_name,
            last_name
        } = validation.value;

        emailBody.dynamicTemplateData = {
            name: `${first_name} ${last_name}`,
            url: `${process.env.FRONTEND_HOST}/create-password?access_token=${AuthConstants.BEARER_PREFIX}${access_token}`
        };
    }

    /**
     * Handles sending a certificate email.
     *
     * @param data - The data to validate.
     * @param emailBody - The email body.
     */
    private async handleSendCertificate(data: {}, emailBody: MailDataRequired): Promise<void>
    {
        const validation: ValidationResult = SendgridDataValidator.validateSendCertificateEmailBody(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const {
            first_name,
            last_name,
            location_name,
            review_id,
            locale
        } = validation.value;

        const reviewerName: string = `${first_name} ${last_name}`;

        emailBody.dynamicTemplateData = {
            name: reviewerName
        };

        const certificateData = {
            ...CertificateContentMappings[locale || SupportedLocale.EN],
            userName: reviewerName,
            createdAt: DateFormatter.formatDate(new Date()),
            locationName: location_name,
            reviewId: review_id
        };

        HandlebarsUtils.registerLink();

        const html: string = await HandlebarsUtils.renderHtml(certificateData);
        const pdfPath: {
            outputPath: string;
            staticPath: string;
        } = await PdfUtils.savePdf(html);
        const attachment: Buffer = await fsExtra.readFile(pdfPath.outputPath);

        emailBody.attachments = [
            {
                content: StringFormatter.toBase64(attachment),
                filename: `${location_name}_${first_name}_${last_name}_${(new Date()).toDateString()}.pdf`,
                type: "application/pdf",
                disposition: "attachment"
            }
        ];

        await ReviewServiceImpl.getInstance().update({
            id: review_id,
            certificate: pdfPath.staticPath
        });
    }

    /**
     * Handles sending an order files email.
     *
     * @param data - The data to validate.
     * @param emailBody - The email body.
     */
    private async handleSendOrderFilesEmail(data: {}, emailBody: MailDataRequired): Promise<void>
    {
        const validation: ValidationResult = SendgridDataValidator.validateSendOrderFilesEmailBody(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const {
            files_path,
            file_name,
            full_name,
        } = validation.value;

        const attachment: Buffer = await fsExtra.readFile(files_path);

        emailBody.attachments = [
            {
                content: StringFormatter.toBase64(attachment),
                filename: file_name,
                type: "application/zip",
                disposition: "attachment"
            }
        ];

        emailBody.dynamicTemplateData = {
            name: `${full_name}`,
        };
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
