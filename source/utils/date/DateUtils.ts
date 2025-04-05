import { DatePriority, IDateRange } from "@utils/date/io/IDateUtils";

export class DateUtils
{
    private static readonly RANGES: IDateRange[] = [
        { max: 7, label: DatePriority.HIGH },
        { max: 14, label: DatePriority.MEDIUM }
    ];

    /**
     * Calculates the priority label based on the number of days remaining
     * from the current date until the provided start date (in milliseconds).
     *
     * The priority is returned as a string representing a range:
     * - "1-7 days" if the start date is within the next 7 days
     * - "8-14 days" if it's between 8 and 14 days from now
     * - "15-30 days" if it's between 15 and 30 days from now
     * - "30+ days" if it's more than 30 days from now
     * - "Overdue" if the start date is in the past
     *
     * @param startDateInMs - The start date in milliseconds (Unix timestamp)
     * @returns A string representing the priority time range
     *
     * @example
     * const priority = calculatePriority(Date.now() + 5 * 86400000);
     * console.log(priority); // Output: "1-7 days"
     */
    public static calculatePriorityInRange(startDateInMs: number): string
    {
        const now: number = Date.now();
        const daysRemaining: number = Math.ceil((startDateInMs - now) / (1000 * 60 * 60 * 24));

        if (daysRemaining <= 0)
        {
            return "Overdue";
        }

        for (const range of DateUtils.RANGES)
        {
            if (daysRemaining <= range.max)
            {
                return range.label;
            }
        }

        return "14+ days";
    }

    /**
     * Calculates the priority label based on the number of days remaining
     * from the current date until the provided start date (in milliseconds).
     *
     * The priority is returned as a string representing a range:
     * - "LOW" if the start date is more than 14 days from now
     * - "MEDIUM" if it's between 8 and 14 days from now
     * - "HIGH" if it's within the next 7 days
     * - "OVERDUE" if the start date is in the past
     *
     * @param startDateInMs - The start date in milliseconds (Unix timestamp)
     * @returns A string representing the priority time range
     */
    public static calculatePriority(startDateInMs: number): string
    {
        const now: number = Date.now();
        const daysRemaining: number = Math.ceil((startDateInMs - now) / (1000 * 60 * 60 * 24));

        if (daysRemaining <= 0)
        {
            return DatePriority.OVERDUE;
        }

        for (const range of DateUtils.RANGES)
        {
            if (daysRemaining <= range.max)
            {
                return range.label;
            }
        }

        return DatePriority.LOW;
    }
}
