import { DateFormatterError } from "@errors/DateFormatterError";

/**
 * Utility class for date formatting.
 */
export class DateFormatter
{
    /**
     * Formats a date to a string.
     *
     * Example: "Jan. 1, 2021"
     *
     * @param date - The date to format.
     * @returns The formatted date.
     */
    public static formatDate(date: Date = new Date()): string
    {
        try
        {
            const options: Intl.DateTimeFormatOptions = {
                month: "short",
                day: "numeric",
                year: "numeric"
            };

            const formatter = new Intl.DateTimeFormat("en-US", options);

            let formattedDate: string = formatter.format(date);

            formattedDate = formattedDate.replace(/^(\w{3})(\s)/, "$1.$2");

            return formattedDate;
        }
        catch (error)
        {
            throw new DateFormatterError(DateFormatterError.FORMATTING_ERROR, `Error formatting date: ${error.message}`);
        }
    }

    /**
     * Converts seconds to milliseconds.
     *
     * @param seconds - The number of seconds to convert.
     * @returns The number of milliseconds.
     */
    public static convertSecondsToMilliseconds(seconds: number): number
    {
        return seconds * 1000;
    }
}
