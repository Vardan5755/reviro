import { EmailService } from "@modules/notification-service/messaging/email/EmailService";
import { EmailProviderFactory } from "@modules/notification-service/messaging/email/factory/EmailProviderFactory";
import { EmailProviderTypes } from "@modules/notification-service/messaging/email/io/EmailProviderTypes";
import { EmailDataValidator } from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
import { ValidationError } from "@errors/ValidationError";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";

const mockProvider = {
    sendEmail: jest.fn()
};

jest.mock("@modules/notification-service/messaging/email/validator/EmailDataValidator");
jest.mock("@modules/notification-service/messaging/email/factory/EmailProviderFactory", () => ({
    EmailProviderFactory: {
        createProvider: jest.fn((type: EmailProviderTypes) =>
        {
            if (type === EmailProviderTypes.SENDGRID)
            {
                return mockProvider;
            }
            throw new Error(`Unsupported email provider: ${type}`);
        })
    }
}));

describe("EmailService", (): void =>
{
    let emailService: EmailService;
    const mockProvider: jest.Mocked<IEmailProvider> = {
        sendEmail: jest.fn()
    } as any;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (EmailProviderFactory.createProvider as jest.Mock).mockImplementation((type: EmailProviderTypes) =>
        {
            if (type === EmailProviderTypes.SENDGRID)
            {
                return mockProvider;
            }
            throw new EmailProviderError(
                EmailProviderError.NOT_SUPPORTED_PROVIDER,
                `Unsupported email provider: ${String(type)}`
            );
        });

        emailService = EmailService.getInstance();
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): EmailService => new EmailService((): void =>
        {
        }, EmailProviderTypes.SENDGRID)).toThrow(InstantiationError);
    });

    it("should return the singleton instance", (): void =>
    {
        const instance1: EmailService = EmailService.getInstance();
        const instance2: EmailService = EmailService.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should validate email body and send email successfully", async (): Promise<void> =>
    {
        const mockBody = { to: "test@example.com", subject: "Test", content: "Hello" };
        (EmailDataValidator.validateSendEmailBody as jest.Mock).mockReturnValue({
            value: mockBody,
            error: null
        });

        await emailService.sendEmail(mockBody);

        expect(EmailDataValidator.validateSendEmailBody).toHaveBeenCalledWith(mockBody);
        expect(mockProvider.sendEmail).toHaveBeenCalledWith(mockBody);
    });

    it("should throw a ValidationError if email body is invalid", async (): Promise<void> =>
    {
        const mockBody = { to: "test@example.com" };
        const mockError = new Error("Invalid email body");
        (EmailDataValidator.validateSendEmailBody as jest.Mock).mockReturnValue({
            value: null,
            error: mockError
        });

        await expect(emailService.sendEmail(mockBody)).rejects.toThrow(ValidationError);
        expect(EmailDataValidator.validateSendEmailBody).toHaveBeenCalledWith(mockBody);
    });

    it("should throw EmailProviderError if provider fails to send email", async (): Promise<void> =>
    {
        const mockBody = { to: "test@example.com", subject: "Test", content: "Hello" };
        (EmailDataValidator.validateSendEmailBody as jest.Mock).mockReturnValue({
            value: mockBody,
            error: null
        });
        mockProvider.sendEmail.mockRejectedValue(new Error("Send failed"));

        await expect(emailService.sendEmail(mockBody)).rejects.toThrow(EmailProviderError);
        expect(mockProvider.sendEmail).toHaveBeenCalledWith(mockBody);
    });
});

