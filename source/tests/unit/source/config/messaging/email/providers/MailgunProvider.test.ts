import { MailgunProvider } from "@config/messaging/email/providers/MailgunProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import nodemailer from "nodemailer";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("nodemailer", () => ({
    createTransport: jest.fn(() => ({
        sendMail: jest.fn()
    }))
}));

process.env.MAILGUN_API_KEY = "fake-api-key";
process.env.MAILGUN_DOMAIN = "fake-domain.com";
process.env.MAILGUN_FROM_EMAIL = "no-reply@fake-domain.com";

describe("MailgunProvider", (): void =>
{
    let mailgunProvider: MailgunProvider;
    let sendMailMock: jest.Mock;

    beforeEach((): void =>
    {
        jest.clearAllMocks();

        sendMailMock = jest.fn().mockResolvedValue("Email sent successfully");

        jest.spyOn(nodemailer, "createTransport").mockReturnValue({
            sendMail: sendMailMock
        } as any);

        mailgunProvider = MailgunProvider.getInstance();
    });

    afterEach((): void =>
    {
        sendMailMock.mockClear();
        jest.clearAllMocks();
    });

    describe("sendEmail", (): void =>
    {
        it("should throw an EmailProviderError if sending email fails", async (): Promise<void> =>
        {
            const errorMessage = "Sending failed";

            const emailData = {
                from: "test1@example.com",
                to: "test@example.com",
                subject: "Test Subject",
                html: "Test Body",
                data: {
                    action: "onboard-customer",
                    access_token: "someValue",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    last_name: "Doe"
                }
            };

            jest.spyOn(nodemailer, "createTransport").mockReturnValue({
                sendMail: sendMailMock
            } as any);

            sendMailMock.mockRejectedValueOnce(new Error(errorMessage));

            await expect(mailgunProvider.sendEmail(emailData))
                .rejects
                .toThrow(new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, `Failed to send email with error: ${errorMessage}`));
        });

        it("should throw an EmailProviderError if sending email fails", async (): Promise<void> =>
        {
            sendMailMock.mockRejectedValueOnce(new Error("Sending failed"));

            await expect(mailgunProvider.sendEmail({}))
                .rejects
                .toThrow(new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "\"from\" is required"));
        });
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): MailgunProvider => new MailgunProvider((): void =>
            {
            }))
                .toThrow(InstantiationError);

            expect((): MailgunProvider => new MailgunProvider((): void =>
            {
            }))
                .toThrow("Error: Instantiation failed: Use MailgunProvider.getInstance() instead of new.");
        });

        it("should return the same instance on multiple calls to getInstance()", (): void =>
        {
            const instance1: MailgunProvider = MailgunProvider.getInstance();
            const instance2: MailgunProvider = MailgunProvider.getInstance();
            expect(instance1).toBe(instance2);
        });
    });
});
