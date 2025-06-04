import {
    AuthPermissions,
    BillingPermissions,
    CompanyPermissions,
    CustomerOrderPermissions,
    CustomerPermissions,
    DashboardPermissions,
    GroupPermissions,
    InventoryPermissions,
    ItemPermissions,
    LocationPermissions,
    NgoPermissions,
    OrderPermissions,
    PartnerPermissions,
    PaymentPermissions,
    PermissionsForPermissions,
    RegionPermissions,
    ReviewerPermissions,
    ReviewPermissions,
    RolePermissions,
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
        ...Object.values(TemplatePermissions),
        ...Object.values(GroupPermissions),
        ...Object.values(RolePermissions),
        ...Object.values(ItemPermissions),
        ...Object.values(InventoryPermissions),
        ...Object.values(PartnerPermissions),
        ...Object.values(RegionPermissions),
        ...Object.values(OrderPermissions),
        ...Object.values(CustomerOrderPermissions)
    ]
};

/**
 * Enum for role types
 */
export enum IRoleTypes
{
    SuperAdmin = "Super Admin",
    TechSuperAdmin = "Tech Super Admin",
    Admin = "Admin",
    FulfillmentAgent = "Fulfillment Agent",
    WarehouseAgent = "Warehouse Agent",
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
    },
    GroupPermissions: {
        tag: "group",
        values: Object.values(GroupPermissions)
    },
    RolePermissions: {
        tag: "role",
        values: Object.values(RolePermissions)
    },
    PermissionsForPermissions: {
        tag: "permission",
        values: Object.values(PermissionsForPermissions)
    },
    ItemPermissions: {
        tag: "item",
        values: Object.values(ItemPermissions)
    },
    InventoryPermissions: {
        tag: "inventory",
        values: Object.values(InventoryPermissions)
    },
    PartnerPermissions: {
        tag: "partner",
        values: Object.values(PartnerPermissions)
    },
    RegionPermissions: {
        tag: "region",
        values: Object.values(RegionPermissions)
    },
    OrderPermissions: {
        tag: "order",
        values: Object.values(OrderPermissions)
    },
    CustomerOrderPermissions: {
        tag: "customer-order",
        values: Object.values(CustomerOrderPermissions)
    }
};

/**
 * Not editable permissions list
 */
export const NotEditablePermissions: string[] = [
    PermissionsForPermissions.CREATE_PERMISSION,
    PermissionsForPermissions.UPDATE_PERMISSION,
    PermissionsForPermissions.DELETE_PERMISSION
];

/**
 * Admin permissions
 */
const AdminPermissions: Record<string, Array<string>> = {
    permissions: AllPermissions.permissions.filter((permission: string): boolean => !permission.includes(":self"))
};

/**
 * Partner admin permissions
 */
const PartnerPermissionsList: Record<string, Array<string>> = {
    permissions: [
        AuthPermissions.READ_AUTH_USER_STRICT,
        UserPermissions.READ_USER_STRICT,
        UserPermissions.CREAT_USER_STRICT,
        UserPermissions.UPDATE_USER_STRICT,
        UserPermissions.DELETE_USER_STRICT,
        GroupPermissions.READ_GROUP_STRICT,
        RolePermissions.READ_ROLE_STRICT,
        GroupPermissions.UPDATE_GROUP_STRICT,
        RolePermissions.UPDATE_ROLE_STRICT,
        GroupPermissions.CREATE_GROUP_STRICT,
        RolePermissions.CREATE_ROLE_STRICT,
        GroupPermissions.DELETE_GROUP_STRICT,
        RolePermissions.DELETE_ROLE_STRICT,
        ItemPermissions.READ_ITEM_STRICT,
        OrderPermissions.READ_ORDER_STRICT,
        OrderPermissions.CREATE_ORDER_STRICT,
        OrderPermissions.UPDATE_ORDER_STRICT,
        OrderPermissions.DELETE_ORDER_STRICT,
        OrderPermissions.SEND_ORDER_FILES_EMAIL,
        CustomerOrderPermissions.READ_CUSTOMER_ORDER_STRICT,
        CustomerOrderPermissions.ASSIGN_CUSTOMER_ORDER,
        CustomerOrderPermissions.CREATE_CUSTOMER_ORDER_STRICT,
        InventoryPermissions.READ_INVENTORY_STRICT,
        InventoryPermissions.UPDATE_INVENTORY_STRICT,
        PermissionsForPermissions.READ_PERMISSION_STRICT
    ]
};

/**
 * Role definitions
 */
export const RoleDefinitions: Record<string, Record<string, Array<string> | boolean>> = {
    [IRoleTypes.SuperAdmin]: {
        is_editable: true,
        permissions: [
            ...AdminPermissions.permissions,
            PermissionsForPermissions.READ_PERMISSION,
            PermissionsForPermissions.READ_PERMISSION_STRICT
        ]
    },
    [IRoleTypes.TechSuperAdmin]: {
        is_editable: false,
        permissions: [
            ...AdminPermissions.permissions,
            ...Object.values(PermissionsForPermissions)
        ]
    },
    [IRoleTypes.Admin]: {
        is_editable: true,
        permissions: AdminPermissions.permissions
    },
    [IRoleTypes.FulfillmentAgent]: {
        is_editable: true,
        permissions: AdminPermissions.permissions
    },
    [IRoleTypes.WarehouseAgent]: {
        is_editable: true,
        permissions: PartnerPermissionsList.permissions
    },
    [IRoleTypes.Customer]: {
        is_editable: false,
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
        is_editable: false,
        permissions: [
            ReviewerPermissions.READ_REVIEWER_SELF,
            ReviewerPermissions.UPDATE_REVIEWER_SELF,
            AuthPermissions.READ_AUTH_USER,
            AuthPermissions.READ_AUTH_USER_SELF,
            AuthPermissions.READ_AUTH_USER_STRICT
        ]
    }
};

