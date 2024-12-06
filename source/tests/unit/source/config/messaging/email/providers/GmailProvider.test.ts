import { GmailProvider } from "@config/messaging/email/providers/GmailProvider";
import { InstantiationError } from "@errors/InstantiationError";
import nodemailer from "nodemailer";
import { EmailProviderError } from "@errors/EmailProviderError";

jest.mock("nodemailer", () => ({
    createTransport: jest.fn().mockReturnValue({
        sendMail: jest.fn()
    })
}));

describe("GmailProvider", (): void =>
{
    beforeAll((): void =>
    {
        process.env.GMAIL_USER = "testuser@gmail.com";
        process.env.GMAIL_PASSWORD = "password123";
    });

    afterAll((): void =>
    {
        jest.resetAllMocks();
    });

    describe("getInstance", (): void =>
    {
        it("should return a single instance of GmailProvider", (): void =>
        {
            const instance1: GmailProvider = GmailProvider.getInstance();
            const instance2: GmailProvider = GmailProvider.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("constructor", (): void =>
    {
        it("should throw an InstantiationError if called directly", (): void =>
        {
            expect((): void =>
            {
                new GmailProvider((): void =>
                {
                });
            }).toThrow(InstantiationError);
        });

        it("should create a valid transporter instance", (): void =>
        {
            const mockTransporter = {
                sendMail: jest.fn().mockResolvedValue("Email sent successfully")
            };

            (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);

            const provider: GmailProvider = GmailProvider.getInstance();

            expect(nodemailer.createTransport).toHaveBeenCalledWith({
                service: "gmail",
                port: 465,
                secure: true,
                auth: {
                    user: process.env.GMAIL_USER,
                    pass: process.env.GMAIL_PASSWORD
                }
            });

            expect(provider).toBeInstanceOf(GmailProvider);
        });
    });
});

describe("sendEmail", (): void =>
{
    let provider: GmailProvider;
    let mockSendMail: jest.Mock;

    beforeEach((): void =>
    {
        provider = GmailProvider.getInstance();
        mockSendMail = provider["transporter"].sendMail as jest.Mock;
    });

    it("should send an email successfully", async (): Promise<void> =>
    {
        const from = "test@example.com";
        const to = "recipient@example.com";
        const subject = "Test Subject";
        const body = "Test Body";

        mockSendMail.mockResolvedValueOnce(true);

        await expect(provider.sendEmail(from, to, subject, body))
            .resolves
            .toBeUndefined();
        expect(mockSendMail).toHaveBeenCalledWith({
            from,
            to,
            subject,
            html: body
        });
    });

    it("should throw an EmailProviderError if sendMail fails", async (): Promise<void> =>
    {
        const from = "test@example.com";
        const to = "recipient@example.com";
        const subject = "Test Subject";
        const body = "Test Body";
        const errorMessage = "Mail server error";

        mockSendMail.mockRejectedValueOnce(new Error(errorMessage));

        await expect(provider.sendEmail(from, to, subject, body))
            .rejects
            .toThrow(
                new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    `Failed to send email with error: ${errorMessage}`
                )
            );
    });
});

