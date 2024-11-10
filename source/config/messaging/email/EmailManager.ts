import { ServiceManager } from "@config/ServiceManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import {
    EmailService
} from "@modules/notification-management-service/messaging/email/EmailService";
import {
    EmailProviderType
} from "@modules/notification-management-service/messaging/email/io/EmailProviderType";

export class EmailManager extends ServiceManager
{
    /**
     * The singleton instance of `EmailManager`.
     *
     * @private
     */
    private static instance: EmailManager;

    /**
     * The email service.
     *
     * @private
     */
    private _emailService: EmailService;

    /**
     * Constructs a new instance of the `EmailManager` class.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    public constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use EmailManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the EmailManager class.
     * @returns The single instance of the EmailManager class.
     */
    public static getInstance(): EmailManager
    {
        if (!EmailManager.instance)
        {
            EmailManager.instance = new EmailManager(Enforce);
        }

        return EmailManager.instance;
    }

    /**
     * Connects to the email service.
     */
    public connect(): Promise<void>
    {
        return new Promise((resolve: (value: (PromiseLike<void> | void)) => void, reject: (reason?: any) => void) =>
        {
            this._emailService = EmailService.getInstance(EmailProviderType.GMAIL, EmailProviderType.MAILGUN, EmailProviderType.SENDGRID, EmailProviderType.AWS_SES);

            resolve();
        });
    }

    /**
     * Disconnects from the email service.
     */
    public gracefulStop(): Promise<void>
    {
        return new Promise((resolve: (value: (PromiseLike<void> | void)) => void, reject: (reason?: any) => void) =>
        {
            resolve();
        });
    }

    /**
     * Gets the email service.
     *
     * @returns The email service.
     */
    public get emailService(): EmailService
    {
        if (!this._emailService)
        {
            throw new ServerError(ServerError.INTERNAL, "Email service instance not initialized.");
        }

        return this._emailService;
    }
}

function Enforce(): void
{
}
