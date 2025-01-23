import {
    AuthPermissions,
    BillingPermissions,
    CompanyPermissions,
    CustomerPermissions,
    DashboardPermissions,
    LocationPermissions,
    NgoPermissions,
    PaymentPermissions,
    ReviewerPermissions,
    ReviewPermissions,
    ShippingPermissions,
    SubscriptionsPermissions,
    TemplatePermissions,
    UserPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";

/**
 * All permissions
 */
const AllPermissions: Record<string, Array<string>> = {
    permissions: [
        ...Object.values(UserPermissions),
        ...Object.values(CustomerPermissions),
        ...Object.values(ReviewerPermissions),
        ...Object.values(CompanyPermissions),
        ...Object.values(LocationPermissions),
        ...Object.values(SubscriptionsPermissions),
        ...Object.values(BillingPermissions),
        ...Object.values(ShippingPermissions),
        ...Object.values(PaymentPermissions),
        ...Object.values(ReviewPermissions),
        ...Object.values(NgoPermissions),
        ...Object.values(AuthPermissions),
        ...Object.values(TemplatePermissions)
    ]
};

/**
 * Enum for role types
 */
export enum IRoleTypes
{
    SuperAdmin = "SuperAdmin",
    Admin = "Admin",
    FulfillmentAgent = "FulfillmentAgent",
    Customer = "Customer",
    Reviewer = "Reviewer"
}

/**
 * Permission definitions
 */
export const PermissionDefinitions = {
    UserPermissions: {
        tag: "user",
        values: Object.values(UserPermissions)
    },
    CustomerPermissions: {
        tag: "customer",
        values: Object.values(CustomerPermissions)
    },
    CompanyPermissions: {
        tag: "company",
        values: Object.values(CompanyPermissions)
    },
    LocationPermissions: {
        tag: "location",
        values: Object.values(LocationPermissions)
    },
    ReviewPermissions: {
        tag: "review",
        values: Object.values(ReviewPermissions)
    },
    PaymentPermissions: {
        tag: "payment",
        values: Object.values(PaymentPermissions)
    },
    NgoPermissions: {
        tag: "ngo",
        values: Object.values(NgoPermissions)
    },
    SubscriptionsPermissions: {
        tag: "subscription",
        values: Object.values(SubscriptionsPermissions)
    },
    BillingPermissions: {
        tag: "billing",
        values: Object.values(BillingPermissions)
    },
    ShippingPermissions: {
        tag: "shipping",
        values: Object.values(ShippingPermissions)
    },
    ReviewerPermissions: {
        tag: "reviewer",
        values: Object.values(ReviewerPermissions)
    },
    AuthPermissions: {
        tag: "auth",
        values: Object.values(AuthPermissions)
    },
    DashboardPermissions: {
        tag: "dashboard",
        values: Object.values(DashboardPermissions)
    },
    TemplatePermissions: {
        tag: "template",
        values: Object.values(TemplatePermissions)
    }
};

/**
 * Admin permissions
 */
const AdminPermissions: Record<string, Array<string>> = {
    permissions: AllPermissions.permissions.filter((permission: string): boolean => !permission.includes(":self"))
};

/**
 * Role definitions
 */
export const RoleDefinitions: Record<string, Record<string, Array<string>>> = {
    [IRoleTypes.SuperAdmin]: AdminPermissions,
    [IRoleTypes.Admin]: AdminPermissions,
    [IRoleTypes.FulfillmentAgent]: AdminPermissions,
    [IRoleTypes.Customer]: {
        permissions: [
            CustomerPermissions.READ_CUSTOMER_SELF,
            CustomerPermissions.UPDATE_CUSTOMER_SELF,
            CompanyPermissions.READ_COMPANY_SELF,
            CompanyPermissions.UPDATE_COMPANY_SELF,
            CompanyPermissions.CREATE_COMPANY,
            LocationPermissions.READ_LOCATION_SELF,
            LocationPermissions.CREATE_LOCATION,
            LocationPermissions.UPDATE_LOCATION_SELF,
            SubscriptionsPermissions.READ_SUBSCRIPTION_SELF,
            SubscriptionsPermissions.UPDATE_SUBSCRIPTION_SELF,
            BillingPermissions.READ_BILLING_SELF,
            BillingPermissions.UPDATE_BILLING_SELF,
            ShippingPermissions.READ_SHIPPING_SELF,
            ShippingPermissions.UPDATE_SHIPPING_SELF,
            ReviewPermissions.READ_REVIEW_SELF,
            NgoPermissions.READ_NGO_SELF,
            PaymentPermissions.ADD_PAYMENT_METHOD,
            PaymentPermissions.CANCEL_STRIPE_SUBSCRIPTION,
            PaymentPermissions.CREATE_STRIPE_SUBSCRIPTION,
            PaymentPermissions.READ_STRIPE_PRICE_SELF,
            PaymentPermissions.READ_STRIPE_INVOICE_SELF,
            AuthPermissions.READ_AUTH_USER,
            AuthPermissions.READ_AUTH_USER_SELF,
            AuthPermissions.READ_AUTH_USER_STRICT,
            TemplatePermissions.READ_TEMPLATE_SELF,
            DashboardPermissions.READ_DASHBOARD_SELF
        ]
    },
    [IRoleTypes.Reviewer]: {
        permissions: [
            ReviewerPermissions.READ_REVIEWER_SELF,
            ReviewerPermissions.UPDATE_REVIEWER_SELF,
            AuthPermissions.READ_AUTH_USER,
            AuthPermissions.READ_AUTH_USER_SELF,
            AuthPermissions.READ_AUTH_USER_STRICT
        ]
    }
};

