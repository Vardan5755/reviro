import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import dotenv from "dotenv";
import nodemailer, { Transporter } from "nodemailer";

dotenv.config();

/**
 * Gmail email provider.
 */
export class GmailProvider implements IEmailProvider
{
    /**
     * Gmail service.
     */
    private static readonly GMAIL: string = "gmail";

    /**
     * The singleton instance of `GmailProvider`.
     *
     * @private
     */
    private static instance: GmailProvider;

    /**
     * Transporter instance for gmail.
     *
     * @private
     */
    private readonly transporter: Transporter;

    /**
     * Constructs a new GmailProvider instance.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GmailProvider.getInstance() instead of new.");
        }

        this.transporter = nodemailer.createTransport({
            service: GmailProvider.GMAIL,
            port: 465,
            secure: true,
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_PASSWORD
            }
        });
    }

    /**
     * Returns the singleton instance of GmailProvider.
     *
     * @returns The singleton instance of GmailProvider.
     */
    public static getInstance(): GmailProvider
    {
        if (!GmailProvider.instance)
        {
            GmailProvider.instance = new GmailProvider(Enforce);
        }

        return GmailProvider.instance;
    }

    /**
     * Sends an email using Gmail.
     *
     * @param from Email sender.
     * @param to Email recipient.
     * @param subject Email subject.
     * @param body Email body.
     */
    public async sendEmail(from: string, to: string, subject: string, body: string): Promise<void>
    {
        try
        {
            await this.transporter.sendMail({
                from,
                to,
                subject,
                html: body
            });
        }
        catch (error)
        {
            throw new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, `Failed to send email with error: ${error.message}`);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
