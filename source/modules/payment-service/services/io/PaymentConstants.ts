/**
 * Constants for payment management service.
 */
export class PaymentConstants
{
    public static readonly SUB_SCHEDULE_START_DATE: StartDate = "now";
    public static readonly SUB_SCHEDULE_END_BEHAVIOR: EndBehavior = "cancel";
}

/**
 * The start date for a subscription schedule.
 */
type StartDate = number | "now";

/**
 * The end behavior for a subscription schedule.
 */
type EndBehavior = "cancel" | "none" | "release" | "renew";

export enum PaymentFlowType
{
    SIGNUP = "SIGNUP",
    SELF_ONBOARDING = "SELF_ONBOARDING",
}
