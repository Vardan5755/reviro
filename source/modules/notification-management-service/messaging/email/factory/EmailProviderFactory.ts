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
    /**
     * Provider factories.
     *
     * @private
     */
    private static readonly providerFactories: Partial<Record<EmailProviderTypes, () => IEmailProvider>> = {
        [EmailProviderTypes.GMAIL]: (): GmailProvider => GmailProvider.getInstance(),
        [EmailProviderTypes.MAILGUN]: (): MailgunProvider => MailgunProvider.getInstance(),
        [EmailProviderTypes.SENDGRID]: (): SendGridProvider => SendGridProvider.getInstance(),
        [EmailProviderTypes.AWS_SES]: (): AwsSesProvider => AwsSesProvider.getInstance()
    };

    /**
     * Provider map proxy.
     *
     * @private
     */
    private static readonly providerMap: Partial<Record<EmailProviderTypes, IEmailProvider>> = new Proxy<Partial<Record<EmailProviderTypes, IEmailProvider>>>(
        {},
        {
            get(target: Partial<Record<EmailProviderTypes, IEmailProvider>>, prop: string | symbol): IEmailProvider
            {
                if (!Object.values(EmailProviderTypes).includes(prop as EmailProviderTypes))
                {
                    throw new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, `Unsupported email provider: ${String(prop)}`);
                }

                const key = prop as EmailProviderTypes;

                if (!target[key])
                {
                    const factory: () => IEmailProvider = EmailProviderFactory.providerFactories[key];

                    if (!factory)
                    {
                        throw new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, `No factory defined for email provider: ${key}`);
                    }

                    target[key] = factory();
                }

                return target[key]!;
            }
        }
    );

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
