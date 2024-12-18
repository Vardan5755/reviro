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
            const emailData = {
                from: "test1@example.com",
                to: "test@example.com",
                subject: "Test Subject",
                html: "Test Body",
                data: {
                    action: "onboard-customer",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    phone_number: "+37499999999",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    gender: "Male",
                    landline_number: "1234567890",
                    source_of_client: "Referral"
                }
            };

            await mailgunProvider.sendEmail(emailData);

            expect(sendMailMock).toHaveBeenCalled();

            expect(sendMailMock).toHaveBeenCalledTimes(1);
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
});
