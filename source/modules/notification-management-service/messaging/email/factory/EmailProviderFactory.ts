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
    EmailProviderTypes
} from "@modules/notification-management-service/messaging/email/io/EmailProviderTypes";

/**
 * Email provider factory.
 */
export class EmailProviderFactory
{
    private static readonly providerMap: Record<EmailProviderTypes, IEmailProvider> = {
        [EmailProviderTypes.GMAIL]: GmailProvider.getInstance(),
        [EmailProviderTypes.MAILGUN]: MailgunProvider.getInstance(),
        [EmailProviderTypes.SENDGRID]: SendGridProvider.getInstance(),
        [EmailProviderTypes.AWS_SES]: AwsSesProvider.getInstance()
    };

    /**
     * Creates an email provider based on the provider type.
     *
     * @param providerType - The email provider type.
     * @returns The email provider.
     * @throws {EmailProviderError} If the provider type is not supported.
     */
    public static createProvider(providerType: EmailProviderTypes): IEmailProvider
    {
        const EmailProvider: IEmailProvider = EmailProviderFactory.providerMap[providerType];

        if (!EmailProvider)
        {
            throw new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, `Not Supported provider: ${providerType}`);
        }

        return EmailProvider;
    }
}
