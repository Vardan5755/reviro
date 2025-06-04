/**
 * The permissions for the user.
 */
export enum UserPermissions
{
    CREATE_USER = "create:user",
    READ_USER = "read:user",
    READ_USER_STRICT = "read:user:strict",
    CREAT_USER_STRICT = "create:user:strict",
    UPDATE_USER_STRICT = "update:user:strict",
    DELETE_USER_STRICT = "delete:user:strict",
    READ_USER_SELF = "read:user:self",
    UPDATE_USER = "update:user",
    UPDATE_USER_SELF = "update:user:self",
    DELETE_USER = "delete:user",
    RESEND_USER_ONBOARDING_EMAIL = "resend:onboarding:email",
    IMPERSONATE_USER = "impersonate:user"
}

/**
 * The permissions for the customer.
 */
export enum CustomerPermissions
{
    CREATE_CUSTOMER = "create:customer",
    ONBOARD_CUSTOMER = "onboard:customer",
    READ_CUSTOMER = "read:customer",
    UPDATE_CUSTOMER = "update:customer",
    DELETE_CUSTOMER = "delete:customer",
    READ_CUSTOMER_SELF = "read:customer:self",
    UPDATE_CUSTOMER_SELF = "update:customer:self",
    READ_CUSTOMER_STRICT = "read:customer:strict",
    RESEND_CUSTOMER_ONBOARDING_EMAIL = "resend:onboarding:email",
    IMPERSONATE_CUSTOMER = "impersonate:customer"
}

/**
 * The permissions for the company.
 */
export enum CompanyPermissions
{
    CREATE_COMPANY = "create:company",
    READ_COMPANY = "read:company",
    UPDATE_COMPANY = "update:company",
    DELETE_COMPANY = "delete:company",
    READ_COMPANY_SELF = "read:company:self",
    UPDATE_COMPANY_SELF = "update:company:self",
    READ_COMPANY_STRICT = "read:company:strict",
    IMPERSONATE_COMPANY = "impersonate:company"
}

/**
 * The permissions for the location.
 */
export enum LocationPermissions
{
    CREATE_LOCATION = "create:location",
    READ_LOCATION = "read:location",
    UPDATE_LOCATION = "update:location",
    DELETE_LOCATION = "delete:location",
    READ_LOCATION_SELF = "read:location:self",
    UPDATE_LOCATION_SELF = "update:location:self",
    READ_LOCATION_STRICT = "read:location:strict",
    IMPERSONATE_LOCATION = "impersonate:location"
}

/**
 * The permissions for the template.
 */
export enum TemplatePermissions
{
    CREATE_TEMPLATE = "create:template",
    READ_TEMPLATE = "read:template",
    UPDATE_TEMPLATE = "update:template",
    DELETE_TEMPLATE = "delete:template",
    READ_TEMPLATE_SELF = "read:template:self",
    UPDATE_TEMPLATE_SELF = "update:template:self",
    READ_TEMPLATE_STRICT = "read:template:strict",
    IMPERSONATE_TEMPLATE = "impersonate:template"
}

/**
 * The permissions for the review.
 */
export enum ReviewPermissions
{
    CREATE_REVIEW = "create:review",
    READ_REVIEW = "read:review",
    UPDATE_REVIEW = "update:review",
    DELETE_REVIEW = "delete:review",
    READ_REVIEW_SELF = "read:review:self",
    UPDATE_REVIEW_SELF = "update:review:self",
    READ_REVIEW_STRICT = "read:review:strict",
    SYNC_REVIEWS = "sync:reviews",
    IMPERSONATE_REVIEW = "impersonate:review",
}

/**
 * The permissions for the payment.
 */
export enum PaymentPermissions
{
    CREATE_STRIPE_CUSTOMER = "create:stripe:customer",
    CHARGE_STRIPE_CUSTOMER = "charge:customer",
    CREATE_STRIPE_SUBSCRIPTION = "create:stripe:subscription",
    CANCEL_STRIPE_SUBSCRIPTION = "cancel:stripe:subscription",
    ADD_PAYMENT_METHOD = "add:payment:method",
    READ_STRIPE_CUSTOMER = "read:stripe:customer",
    READ_STRIPE_CUSTOMER_SELF = "read:stripe:customer:self",
    READ_STRIPE_PRICE = "read:stripe:price",
    READ_STRIPE_PRICE_SELF = "read:stripe:price:self",
    READ_STRIPE_INVOICE = "read:stripe:invoice",
    READ_STRIPE_INVOICE_SELF = "read:stripe:invoice:self",
    CREATE_CHECKOUT_SESSION = "create:checkout:session",
}

/**
 * The permissions for the ngo.
 */
export enum NgoPermissions
{
    CREATE_NGO = "create:ngo",
    READ_NGO = "read:ngo",
    UPDATE_NGO = "update:ngo",
    DELETE_NGO = "delete:ngo",
    READ_NGO_SELF = "read:ngo:self",
    UPDATE_NGO_SELF = "update:ngo:self",
    READ_NGO_STRICT = "read:ngo:strict",
    IMPERSONATE_NGO = "impersonate:ngo"
}

/**
 * The permissions for the subscription.
 */
export enum SubscriptionsPermissions
{
    CREATE_SUBSCRIPTION = "create:subscription",
    READ_SUBSCRIPTION = "read:subscription",
    UPDATE_SUBSCRIPTION = "update:subscription",
    DELETE_SUBSCRIPTION = "delete:subscription",
    READ_SUBSCRIPTION_SELF = "read:subscription:self",
    UPDATE_SUBSCRIPTION_SELF = "update:subscription:self",
    READ_SUBSCRIPTION_STRICT = "read:subscription:strict",
    IMPERSONATE_SUBSCRIPTION = "impersonate:subscription"
}

/**
 * The permissions for the billing.
 */
export enum BillingPermissions
{
    CREATE_BILLING = "create:billing",
    READ_BILLING = "read:billing",
    UPDATE_BILLING = "update:billing",
    DELETE_BILLING = "delete:billing",
    READ_BILLING_SELF = "read:billing:self",
    UPDATE_BILLING_SELF = "update:billing:self",
    READ_BILLING_STRICT = "read:billing:strict",
    IMPERSONATE_BILLING = "impersonate:billing"
}

/**
 * The permissions for the shipping.
 */
export enum ShippingPermissions
{
    CREATE_SHIPPING = "create:shipping",
    READ_SHIPPING = "read:shipping",
    UPDATE_SHIPPING = "update:shipping",
    DELETE_SHIPPING = "delete:shipping",
    READ_SHIPPING_SELF = "read:shipping:self",
    UPDATE_SHIPPING_SELF = "update:shipping:self",
    READ_SHIPPING_STRICT = "read:shipping:strict",
    IMPERSONATE_SHIPPING = "impersonate:shipping"
}

/**
 * The permissions for the reviewer.
 */
export enum ReviewerPermissions
{
    CREATE_REVIEWER = "create:reviewer",
    READ_REVIEWER = "read:reviewer",
    UPDATE_REVIEWER = "update:reviewer",
    DELETE_REVIEWER = "delete:reviewer",
    READ_REVIEWER_SELF = "read:reviewer:self",
    UPDATE_REVIEWER_SELF = "update:reviewer:self",
    READ_REVIEWER_STRICT = "read:reviewer:strict",
    IMPERSONATE_REVIEWER = "impersonate:reviewer"
}

/**
 * The permissions for the auth.
 */
export enum AuthPermissions
{
    READ_AUTH_USER = "read:auth:user",
    READ_AUTH_USER_SELF = "read:auth:user:self",
    READ_AUTH_USER_STRICT = "read:auth:user:strict",
}

/**
 * The permissions for the dashboard.
 */
export enum DashboardPermissions
{
    READ_DASHBOARD = "read:dashboard",
    READ_DASHBOARD_SELF = "read:dashboard:self",
}

/**
 * The permissions for the group.
 */
export enum GroupPermissions
{
    CREATE_GROUP = "create:group",
    READ_GROUP = "read:group",
    UPDATE_GROUP = "update:group",
    DELETE_GROUP = "delete:group",
    READ_GROUP_SELF = "read:group:self",
    UPDATE_GROUP_SELF = "update:group:self",
    CREATE_GROUP_STRICT = "create:group:strict",
    UPDATE_GROUP_STRICT = "update:group:strict",
    DELETE_GROUP_STRICT = "delete:group:strict",
    READ_GROUP_STRICT = "read:group:strict",
}

/**
 * The permissions for the role.
 */
export enum RolePermissions
{
    CREATE_ROLE = "create:role",
    READ_ROLE = "read:role",
    UPDATE_ROLE = "update:role",
    DELETE_ROLE = "delete:role",
    READ_ROLE_SELF = "read:role:self",
    UPDATE_ROLE_SELF = "update:role:self",
    CREATE_ROLE_STRICT = "create:role:strict",
    UPDATE_ROLE_STRICT = "update:role:strict",
    DELETE_ROLE_STRICT = "delete:role:strict",
    READ_ROLE_STRICT = "read:role:strict"
}

/**
 * The permissions for the permission.
 */
export enum PermissionsForPermissions
{
    CREATE_PERMISSION = "create:permission",
    READ_PERMISSION = "read:permission",
    UPDATE_PERMISSION = "update:permission",
    DELETE_PERMISSION = "delete:permission",
    READ_PERMISSION_SELF = "read:permission:self",
    UPDATE_PERMISSION_SELF = "update:permission:self",
    READ_PERMISSION_STRICT = "read:permission:strict"
}

/**
 * The permissions for the items.
 */
export enum ItemPermissions
{
    CREATE_ITEM = "create:item",
    READ_ITEM = "read:item",
    UPDATE_ITEM = "update:item",
    DELETE_ITEM = "delete:item",
    READ_ITEM_SELF = "read:item:self",
    UPDATE_ITEM_SELF = "update:item:self",
    UPDATE_ITEM_STRICT = "update:item:strict",
    READ_ITEM_STRICT = "read:item:strict"
}

/**
 * The permissions for the inventory items.
 */
export enum InventoryPermissions
{
    CREATE_INVENTORY = "create:inventory",
    READ_INVENTORY = "read:inventory",
    UPDATE_INVENTORY = "update:inventory",
    DELETE_INVENTORY = "delete:inventory",
    READ_INVENTORY_SELF = "read:inventory:self",
    UPDATE_INVENTORY_SELF = "update:inventory:self",
    UPDATE_INVENTORY_STRICT = "update:inventory:strict",
    READ_INVENTORY_STRICT = "read:inventory:strict"
}

/**
 * The permissions for the partners.
 */
export enum PartnerPermissions
{
    CREATE_PARTNER = "create:partner",
    READ_PARTNER = "read:partner",
    UPDATE_PARTNER = "update:partner",
    DELETE_PARTNER = "delete:partner",
    READ_PARTNER_SELF = "read:partner:self",
    UPDATE_PARTNER_SELF = "update:partner:self",
    READ_PARTNER_STRICT = "read:partner:strict"
}

export enum OrderPermissions
{
    CREATE_ORDER = "create:order",
    CREATE_ORDER_STRICT = "create:order:strict",
    READ_ORDER = "read:order",
    UPDATE_ORDER = "update:order",
    UPDATE_ORDER_STRICT = "update:order:strict",
    UPDATE_ORDER_SELF = "update:order:self",
    DELETE_ORDER = "delete:order",
    DELETE_ORDER_STRICT = "delete:order:strict",
    READ_ORDER_SELF = "read:order:self",
    READ_ORDER_STRICT = "read:order:strict",
    SEND_ORDER_FILES_EMAIL = "send:order:files:email",
}

/**
 * The permissions for the regions.
 */
export enum RegionPermissions
{
    CREATE_REGION = "create:region",
    READ_REGION = "read:region",
    UPDATE_REGION = "update:region",
    DELETE_REGION = "delete:region",
    READ_REGION_SELF = "read:region:self",
    UPDATE_REGION_SELF = "update:region:self",
    READ_REGION_STRICT = "read:region:strict"
}

/**
 * The permissions for the inventory items.
 */
export enum CustomerOrderPermissions
{
    CREATE_CUSTOMER_ORDER = "create:customer:order",
    CREATE_CUSTOMER_ORDER_STRICT = "create:customer:order:strict",
    READ_CUSTOMER_ORDER = "read:customer:order",
    UPDATE_CUSTOMER_ORDER = "update:customer:order",
    DELETE_CUSTOMER_ORDER = "delete:customer:order",
    READ_CUSTOMER_ORDER_SELF = "read:customer:order:self",
    UPDATE_CUSTOMER_ORDER_SELF = "update:customer:order:self",
    UPDATE_CUSTOMER_ORDER_STRICT = "update:customer:order:strict",
    READ_CUSTOMER_ORDER_STRICT = "read:customer:order:strict",
    ASSIGN_CUSTOMER_ORDER = "assign:customer:order",
}
