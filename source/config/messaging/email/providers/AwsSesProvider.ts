import { SendEmailCommand, SESClient } from "@aws-sdk/client-ses";
import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import {
    AwsSeSDataValidator
} from "@config/messaging/email/validator/AwsSeSDataValidator";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";

import dotenv from "dotenv";
import { ValidationResult } from "joi";

dotenv.config();

/**
 * AWS SES email provider.
 */
export class AwsSesProvider implements IEmailProvider
{
    /**
     * The singleton instance of `AwsSesProvider`.
     *
     * @private
     */
    private static instance: AwsSesProvider;

    /**
     * SES instance.
     * @private
     */
    private ses: SESClient;

    /**
     * Constructs a new AwsSesProvider instance.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AwsSesProvider.getInstance() instead of new.");
        }

        this.ses = new SESClient({ region: process.env.AWS_REGION });
    }

    /**
     * Returns the singleton instance of AwsSesProvider.
     *
     * @returns The singleton instance of AwsSesProvider.
     */
    public static getInstance(): AwsSesProvider
    {
        if (!AwsSesProvider.instance)
        {
            AwsSesProvider.instance = new AwsSesProvider(Enforce);
        }

        return AwsSesProvider.instance;
    }

    /**
     * Sends an email using AWS SES.
     *
     * @param body Email body.
     */
    public async sendEmail(body: {}): Promise<void>
    {
        const validation: ValidationResult = AwsSeSDataValidator.validateSendOnboardingEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { from, to, subject, data } = validation.value;

        try
        {
            await this.ses.send(new SendEmailCommand({
                Source: from,
                Destination: { ToAddresses: [to] },
                Message: {
                    Subject: { Data: subject },
                    Body: { Html: { Data: data } }
                }
            }));
        }
        catch (error)
        {
            throw new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, `Failed to send email with error: ${error.message}`);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
