import { MailgunProvider } from "@config/messaging/email/providers/MailgunProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import nodemailer from "nodemailer";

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
        sendMailMock = jest.fn().mockResolvedValue("Email sent successfully");

        jest.spyOn(nodemailer, "createTransport").mockReturnValue({
            sendMail: sendMailMock
        } as any);

        mailgunProvider = MailgunProvider.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("sendEmail", (): void =>
    {
        it("should send an email successfully", async (): Promise<void> =>
        {
            await mailgunProvider.sendEmail("test1@example.com", "test@example.com", "Test Subject", "Test Body");

            expect(sendMailMock).toHaveBeenCalledWith({
                from: "test1@example.com",
                to: "test@example.com",
                subject: "Test Subject",
                html: "Test Body"
            });

            expect(sendMailMock).toHaveBeenCalledTimes(1);
        });

        it("should throw an EmailProviderError if sending email fails", async (): Promise<void> =>
        {
            sendMailMock.mockRejectedValueOnce(new Error("Sending failed"));

            try
            {
                await mailgunProvider.sendEmail("test1@example.com", "test@example.com", "Test Subject", "Test Body");
            }
            catch (error)
            {
                expect(error).toBeInstanceOf(EmailProviderError);
                expect(error.message).toBe("Failed to send email with error: Sending failed");
            }
        });
    });
});
