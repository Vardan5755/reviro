/**
 * Email provider interface.
 */
export interface IEmailProvider
{
    sendEmail(from: string, to: string, subject: string, body: {}): Promise<void>;
}
