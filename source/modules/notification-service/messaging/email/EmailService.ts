import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";

import {
    EmailProviderFactory
} from "@modules/notification-service/messaging/email/factory/EmailProviderFactory";
import {
    EmailProviderTypes
} from "@modules/notification-service/messaging/email/io/EmailProviderTypes";
import {
    EmailDataValidator
} from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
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
    constructor(enforce: () => void, ...providerTypes: EmailProviderTypes[])
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use EmailService.getInstance() instead of new.");
        }

        this.providers = providerTypes.map((type: EmailProviderTypes): IEmailProvider => EmailProviderFactory.createProvider(type));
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
            EmailService.instance = new EmailService(Enforce, EmailProviderTypes.SENDGRID);
        }

        return EmailService.instance;
    }

    /**
     * Sends an email using the available email providers.
     *
     * @param body Email body.
     */
    public async sendEmail(body: {}): Promise<void>
    {
        const validation: ValidationResult = EmailDataValidator.validateSendEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        // TODO: Implement sending email using multiple providers later if there is a need.
        // for (const provider of this.providers)
        // {
        const sendGridProvider: IEmailProvider = this.providers[0];

        try
        {
            await sendGridProvider.sendEmail(validation.value);
            logger.info(`Email sent successfully via ${sendGridProvider.constructor.name}`);

            return;
        }
        catch (error)
        {
            if (error instanceof ValidationError)
            {
                throw new ValidationError(ValidationError.INPUT, error.message);
            }

            const errMessage: string = `Failed to send email via ${sendGridProvider.constructor.name}: ${error.message}`;
            logger.error(errMessage);
            throw new EmailProviderError(EmailProviderError.ALL_PROVIDERS_FAILED, errMessage);
        }
        // }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
