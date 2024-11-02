export enum AuthProperties
{
    BEARER_PREFIX = "Bearer ",
    ACCESS_TOKEN = "access_token",
    LOGIN_ROUTE = "/api/v1/auth/login",
    USER_PROTECTED_ROUTE = "/api/v1/auth/user/profile",
    CUSTOMER_PROTECTED_ROUTE = "/api/v1/auth/customer/profile",
    EMPTY_SPACE = " ",
    EMAIL = "email",
    SELF = ":self",
}
