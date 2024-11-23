import { SendGridProvider } from "@config/messaging/email/providers/SendGridProvider";
import { InstantiationError } from "@errors/InstantiationError";
import { EmailProviderError } from "@errors/EmailProviderError";
import SendgridClient, { MailDataRequired } from "@sendgrid/mail";
import dotenv from "dotenv";

const mailData: MailDataRequired = {
    from: "recipient1@example.com",
    html: "<p>Some HTML content</p>"
};

jest.mock("dotenv", () => ({
    config: jest.fn()
}));

jest.mock("@sendgrid/mail", () => ({
    setApiKey: jest.fn(),
    send: jest.fn()
}));

describe("SendGridProvider", (): void =>
{
    beforeEach((): void =>
    {
        dotenv.config();
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): SendGridProvider => new SendGridProvider((): void =>
            {
            })).toThrowError(InstantiationError);
            expect((): SendGridProvider => new SendGridProvider((): void =>
            {
            })).toThrowError(
                "Error: Instantiation failed: Use SendGridProvider.getInstance() instead of new."
            );
        });

        it("should return the same instance on multiple calls to getInstance()", (): void =>
        {
            const instance1: SendGridProvider = SendGridProvider.getInstance();
            const instance2: SendGridProvider = SendGridProvider.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("sendEmail Method", (): void =>
    {
        const sendEmailMock = jest.spyOn(SendgridClient, "send");

        it("should send email using SendGrid", async (): Promise<void> =>
        {
            sendEmailMock.mockResolvedValueOnce([
                {
                    statusCode: 202,
                    body: { message: "Success" },
                    headers: {
                        "Content-Type": "application/json"
                    }
                },
                {}
            ]);

            const provider: SendGridProvider = SendGridProvider.getInstance();
            await provider.sendEmail("recipient1@example.com", "recipient@example.com", "Test Subject", mailData);

            expect(sendEmailMock).toHaveBeenCalledWith({
                from: "recipient1@example.com",
                html: "<p>Some HTML content</p>",
                subject: "Test Subject",
                to: "recipient@example.com"

            });
        });

        it("should throw EmailProviderError if SendGrid client fails", async (): Promise<void> =>
        {
            jest.spyOn(SendgridClient, "send").mockRejectedValueOnce(new Error("SendGrid Error"));

            const provider: SendGridProvider = SendGridProvider.getInstance();

            try
            {
                await provider.sendEmail("recipient1@example.com", "recipient@example.com", "Test Subject", mailData);
            }
            catch (error)
            {
                expect(error).toBeInstanceOf(EmailProviderError);
                expect(error.message).toBe("Failed to send email with error: SendGrid Error");
            }

            expect(SendgridClient.send).toHaveBeenCalled();
        });
    });

    describe("Constructor and Environment Setup", (): void =>
    {
        it("should call SendgridClient.setApiKey with correct API key", (): void =>
        {
            const spySetApiKey = jest.spyOn(SendgridClient, "setApiKey");
            SendGridProvider.getInstance();
            expect(spySetApiKey).toHaveBeenCalledWith(process.env.SENDGRID_API_KEY);
        });
    });
});
