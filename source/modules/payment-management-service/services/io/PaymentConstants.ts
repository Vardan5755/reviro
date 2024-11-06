export class PaymentConstants
{
    public static readonly SUB_SCHEDULE_START_DATE: StartDate = "now";
    public static readonly SUB_SCHEDULE_END_BEHAVIOR: EndBehavior = "cancel";
}

type StartDate = number | "now";
type EndBehavior = "cancel" | "none" | "release" | "renew";
