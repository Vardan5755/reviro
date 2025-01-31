import { EmailProviderFactory } from "@modules/notification-service/messaging/email/factory/EmailProviderFactory";
import { GmailProvider } from "@config/messaging/email/providers/GmailProvider";
import { MailgunProvider } from "@config/messaging/email/providers/MailgunProvider";
import { SendGridProvider } from "@config/messaging/email/providers/SendGridProvider";
import { AwsSesProvider } from "@config/messaging/email/providers/AwsSesProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { EmailProviderTypes } from "@modules/notification-service/messaging/email/io/EmailProviderTypes";
import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";

describe("EmailProviderFactory", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    test("should throw an error when no factory is defined for a provider", (): void =>
    {
        const originalProviderFactories = EmailProviderFactory["providerFactories"];

        const mockProviderFactories = { ...originalProviderFactories };
        mockProviderFactories[EmailProviderTypes.GMAIL] = undefined;

        Object.defineProperty(EmailProviderFactory, "providerFactories", {
            value: mockProviderFactories,
            writable: false
        });

        expect((): void =>
        {
            EmailProviderFactory.createProvider(EmailProviderTypes.GMAIL);
        }).toThrow(EmailProviderError);
        expect((): void =>
        {
            EmailProviderFactory.createProvider(EmailProviderTypes.GMAIL);
        }).toThrow("No factory defined for email provider: GMAIL");

        Object.defineProperty(EmailProviderFactory, "providerFactories", {
            value: originalProviderFactories,
            writable: false
        });
    });

    test("should create a GmailProvider instance", (): void =>
    {
        const gmailInstance = GmailProvider.getInstance = jest.fn().mockReturnValue({} as GmailProvider);
        const provider: IEmailProvider = EmailProviderFactory.createProvider(EmailProviderTypes.GMAIL);
        expect(gmailInstance).toHaveBeenCalled();
        expect(provider).toBeInstanceOf(Object);
    });

    test("should create a MailgunProvider instance", (): void =>
    {
        const mailgunInstance = MailgunProvider.getInstance = jest.fn().mockReturnValue({} as MailgunProvider);
        const provider: IEmailProvider = EmailProviderFactory.createProvider(EmailProviderTypes.MAILGUN);
        expect(mailgunInstance).toHaveBeenCalled();
        expect(provider).toBeInstanceOf(Object);
    });

    test("should create a SendGridProvider instance", (): void =>
    {
        const sendGridInstance = SendGridProvider.getInstance = jest.fn().mockReturnValue({} as SendGridProvider);
        const provider: IEmailProvider = EmailProviderFactory.createProvider(EmailProviderTypes.SENDGRID);
        expect(sendGridInstance).toHaveBeenCalled();
        expect(provider).toBeInstanceOf(Object);
    });

    test("should create an AwsSesProvider instance", (): void =>
    {
        const awsSesInstance = AwsSesProvider.getInstance = jest.fn().mockReturnValue({} as AwsSesProvider);
        const provider: IEmailProvider = EmailProviderFactory.createProvider(EmailProviderTypes.AWS_SES);
        expect(awsSesInstance).toHaveBeenCalled();
        expect(provider).toBeInstanceOf(Object);
    });

    test("should throw an error for unsupported provider type", (): void =>
    {
        expect((): void =>
        {
            EmailProviderFactory.createProvider("UNSUPPORTED_PROVIDER" as EmailProviderTypes);
        }).toThrow(EmailProviderError);
        expect((): void =>
        {
            EmailProviderFactory.createProvider("UNSUPPORTED_PROVIDER" as EmailProviderTypes);
        }).toThrow("Unsupported email provider: UNSUPPORTED_PROVIDER");
    });

    test("should throw an error when provider is not found in providerMap", (): void =>
    {
        const originalProviderMap = { ...EmailProviderFactory["providerMap"] };

        Object.defineProperty(EmailProviderFactory, "providerMap", {
            value: {},
            writable: false,
        });

        expect((): void =>
        {
            EmailProviderFactory.createProvider(EmailProviderTypes.GMAIL);
        }).toThrow(EmailProviderError);

        expect((): void =>
        {
            EmailProviderFactory.createProvider(EmailProviderTypes.GMAIL);
        }).toThrow(`Not Supported provider: ${EmailProviderTypes.GMAIL}`);

        Object.defineProperty(EmailProviderFactory, "providerMap", {
            value: originalProviderMap,
            writable: false,
        });
    });
});
