import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import {
    AwsSesProvider
} from "@config/messaging/email/providers/AwsSesProvider";
import { GmailProvider } from "@config/messaging/email/providers/GmailProvider";
import {
    MailgunProvider
} from "@config/messaging/email/providers/MailgunProvider";
import {
    SendGridProvider
} from "@config/messaging/email/providers/SendGridProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import {
    EmailProviderType
} from "@modules/notification-management-service/messaging/email/io/EmailProviderType";

/**
 * Email provider factory.
 */
export class EmailProviderFactory
{
    /**
     * Creates an email provider based on the provider type.
     *
     * @param providerType - The email provider type.
     * @returns The email provider.
     * @throws {EmailProviderError} If the provider type is not supported.
     */
    static createProvider(providerType: EmailProviderType): IEmailProvider
    {
        const providerMap: Record<EmailProviderType, IEmailProvider> = {
            [EmailProviderType.GMAIL]: GmailProvider.getInstance(),
            [EmailProviderType.MAILGUN]: MailgunProvider.getInstance(),
            [EmailProviderType.SENDGRID]: SendGridProvider.getInstance(),
            [EmailProviderType.AWS_SES]: AwsSesProvider.getInstance()
        };

        const EmailProvider = providerMap[providerType];

        if (!EmailProvider)
        {
            throw new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, `Not Supported provider: ${providerType}`);
        }

        return EmailProvider;
    }
}
