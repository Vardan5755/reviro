import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import SendgridClient, { MailDataRequired } from "@sendgrid/mail";
import dotenv from "dotenv";

dotenv.config();

/**
 * SendGrid email provider.
 */
export class SendGridProvider implements IEmailProvider
{
    /**
     * The singleton instance of `SendGridProvider`.
     *
     * @private
     */
    private static instance: SendGridProvider;

    /**
     * Constructs a new SendGridProvider instance.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SendGridProvider.getInstance() instead of new.");
        }

        SendgridClient.setApiKey(process.env.SENDGRID_API_KEY);
    }

    /**
     * Returns the singleton instance of SendGridProvider.
     *
     * @returns The singleton instance of SendGridProvider.
     */
    public static getInstance(): SendGridProvider
    {
        if (!SendGridProvider.instance)
        {
            SendGridProvider.instance = new SendGridProvider(Enforce);
        }

        return SendGridProvider.instance;
    }

    /**
     * Sends an email using SendGrid.
     *
     * @param from Email sender.
     * @param to Email recipient.
     * @param subject Email subject.
     * @param body Email body.
     */
    public async sendEmail(from: string, to: string, subject: string, body: MailDataRequired): Promise<void>
    {
        try
        {
            await SendgridClient.send({
                from,
                to,
                subject,
                ...body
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
