import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";

import {
    EmailProviderFactory
} from "@modules/notification-management-service/messaging/email/factory/EmailProviderFactory";
import {
    EmailProviderType
} from "@modules/notification-management-service/messaging/email/io/EmailProviderType";
import {
    EmailDataValidator
} from "@modules/notification-management-service/messaging/email/validator/EmailDataValidator";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * The EmailService class.
 *
 * This class provides methods to send emails using different email providers.
 */
export class EmailService
{
    /**
     * The singleton instance of `EmailService`.
     *
     * @private
     */
    private static instance: EmailService;

    /**
     * The email providers.
     *
     * @private
     */
    private readonly providers: IEmailProvider[];

    /**
     * Constructs a new EmailService instance.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @param providerTypes - The email provider types.
     */
    constructor(enforce: () => void, providerTypes: EmailProviderType[])
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use EmailService.getInstance() instead of new.");
        }

        this.providers = providerTypes.map((type: EmailProviderType) => EmailProviderFactory.createProvider(type));
    }

    /**
     * Returns the singleton instance of EmailService.
     *
     * @returns The singleton instance of EmailService.
     */
    public static getInstance(): EmailService
    {
        if (!EmailService.instance)
        {
            EmailService.instance = new EmailService(Enforce, [
                EmailProviderType.GMAIL,
                EmailProviderType.MAILGUN,
                EmailProviderType.SENDGRID,
                EmailProviderType.AWS_SES
            ]);
        }

        return EmailService.instance;
    }

    /**
     * Sends an email using the available email providers.
     *
     * @param body Email body.
     */
    async sendEmail(body: {}): Promise<void>
    {
        const validation: ValidationResult = EmailDataValidator.validateSendEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { to, subject, data } = validation.value;

        for (const provider of this.providers)
        {
            try
            {
                await provider.sendEmail(to, subject, data);
                logger.info(`Email sent successfully via ${provider.constructor.name}`);

                return;
            }
            catch (error)
            {
                logger.error(`Failed to send email via ${provider.constructor.name}: ${error}`);
            }
        }

        throw new EmailProviderError(EmailProviderError.ALL_PROVIDERS_FAILED, "All email providers failed to send the email");
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
