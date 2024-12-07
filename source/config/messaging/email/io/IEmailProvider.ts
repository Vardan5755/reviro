/**
 * Email provider interface.
 */
export interface IEmailProvider
{
    sendEmail(body: {}): Promise<void>;
}
