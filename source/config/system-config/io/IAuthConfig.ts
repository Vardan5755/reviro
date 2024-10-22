/**
 * Interface for the AuthConfig object.
 * @interface IAuthConfig
 */
export interface IAuthConfig
{
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
    sessionSecret: string;
    frontend_url: string;
}
