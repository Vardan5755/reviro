import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";
import {
    MailgunDataValidator
} from "@config/messaging/email/validator/MailgunDataValidator";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import nodemailer, { Transporter } from "nodemailer";
import mailgun from "nodemailer-mailgun-transport";

dotenv.config();

/**
 * Mailgun email provider.
 */
export class MailgunProvider implements IEmailProvider
{
    /**
     * The singleton instance of `MailgunProvider`.
     *
     * @private
     */
    private static instance: MailgunProvider;

    /**
     * Transporter instance for gmail.
     *
     * @private
     */
    private readonly transporter: Transporter;

    /**
     * Constructs a new MailgunProvider instance.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use MailgunProvider.getInstance() instead of new.");
        }

        this.transporter = nodemailer.createTransport(mailgun({
            auth: {
                api_key: process.env.MAILGUN_API_KEY,
                domain: process.env.MAILGUN_DOMAIN
            }
        }));
    }

    /**
     * Returns the singleton instance of MailgunProvider.
     *
     * @returns The singleton instance of MailgunProvider.
     */
    public static getInstance(): MailgunProvider
    {
        if (!MailgunProvider.instance)
        {
            MailgunProvider.instance = new MailgunProvider(Enforce);
        }

        return MailgunProvider.instance;
    }

    /**
     * Sends an email using Mailgun.
     *
     * @param body Email body.
     */
    public async sendEmail(body: {}): Promise<void>
    {
        const validation: ValidationResult = MailgunDataValidator.validateSendOnboardingEmailBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { from, to, subject, data } = validation.value;

        try
        {
            await this.transporter.sendMail({
                from,
                to,
                subject,
                html: data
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
