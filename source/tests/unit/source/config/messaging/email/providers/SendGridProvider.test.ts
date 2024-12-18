import { SendGridProvider } from "@config/messaging/email/providers/SendGridProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import SendgridClient from "@sendgrid/mail";
import dotenv from "dotenv";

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
            }))
                .toThrow(InstantiationError);

            expect((): SendGridProvider => new SendGridProvider((): void =>
            {
            }))
                .toThrow("Error: Instantiation failed: Use SendGridProvider.getInstance() instead of new.");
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
            await provider.sendEmail({
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                html: "Test Body",
                data: {
                    action: "onboard-customer",
                    access_token: "access_token",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    phone_number: "+37499999999",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    gender: "Male",
                    landline_number: "1234567890",
                    source_of_client: "Referral"
                }
            });

            expect(sendEmailMock).toHaveBeenCalled();
        });

        it("should throw EmailProviderError if SendGrid client fails", async (): Promise<void> =>
        {
            jest.spyOn(SendgridClient, "send").mockRejectedValueOnce(new Error("SendGrid Error"));

            const provider: SendGridProvider = SendGridProvider.getInstance();

            await expect(provider.sendEmail({}))
                .rejects
                .toThrow(new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "\"from\" is required"
                ));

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
