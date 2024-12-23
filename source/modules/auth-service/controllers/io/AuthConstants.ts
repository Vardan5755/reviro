export class AuthConstants
{
    public static readonly BEARER_PREFIX: string = "Bearer ";
    public static readonly ACCESS_TOKEN: string = "access_token";
    public static readonly AUTHORIZATION: string = "authorization";
    public static readonly LOGIN_ROUTE: string = "/api/v1/auth/login";
    public static readonly USER_PROTECTED_ROUTE: string = "/api/v1/auth/protected";
    public static readonly EMPTY_SPACE: string = " ";
    public static readonly EMAIL: string = "email";
    public static readonly SELF: string = ":self";
    public static readonly OAUTH: string = "sso";
    public static readonly LOCAL: string = "local";
    public static readonly CALLBACK_ROUTE: string = "callback";
    public static BACK: string = "back";
}
