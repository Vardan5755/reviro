import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import {
    SendGridTemplates
} from "@config/messaging/email/io/ISendGridTemplates";
import {
    SendgridDataValidator
} from "@config/messaging/email/validator/SendgridDataValidator";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import SendgridClient, { MailDataRequired } from "@sendgrid/mail";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import pino from "pino";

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
        const validation: ValidationResult = SendgridDataValidator.validateSendOnboardingEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { from, to, subject, data } = validation.value;

        try
        {
            const emailBody: MailDataRequired = {
                from,
                to,
                subject,
                templateId: SendGridTemplates[data.action].templateId
            };

            switch (data.action)
            {
                case Actions.ONBOARD_CUSTOMER:
                    emailBody.dynamicTemplateData = {
                        url: `${process.env.FRONTEND_HOST}/create-password?access_token=${data.access_token}`
                    };
                    break;
                case Actions.FORGOT_PASSWORD:
                    emailBody.dynamicTemplateData = {
                        url: `${process.env.FRONTEND_HOST}/create-password?access_token=${data.access_token}`
                    };
                    break;
                default:
                    logger.warn(`Not supported action: ${data.action}`);
                    break;
            }

            await SendgridClient.send(emailBody);
        }
        catch (error)
        {
            const errMessage: string = `Failed to send email with error: ${error.response?.body?.errors[0]?.message || error.message}`;
            logger.error(errMessage);
            throw new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, errMessage);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
