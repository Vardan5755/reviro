import Decimal from "decimal.js";
import Rounding = Decimal.Rounding;

/**
 * NumberFormatter class is used to format numbers.
 */
export class NumberFormatter
{
    /**
     * Formats a number to a specific number of decimal places.
     *
     * @param value The number to format.
     * @param decimalPlaces The number of decimal places to format to.
     * @param rounding The rounding mode to use.
     * @returns The formatted number.
     */
    public static toDecimal(value: number, decimalPlaces: number = 1, rounding: Rounding = Decimal.ROUND_HALF_UP): number
    {
        return new Decimal(value).toDecimalPlaces(decimalPlaces, rounding).toNumber();
    }

    /**
     * Formats a number to a fixed number of decimal places.
     *
     * @param value The number to format.
     * @param fractionDigits The number of decimal places to format to.
     * @returns The formatted number as a string.
     */
    public static roundToFixed(value: number, fractionDigits: number = 1): string
    {
        return value.toFixed(fractionDigits);
    }

    /**
     * Divides a number by a divisor and rounds the result to a fixed number of decimal places.
     *
     * @param value The number to divide.
     * @param divisor The divisor.
     * @param fractionDigits The number of decimal places to round to.
     * @returns The result of the division rounded to the specified number of decimal places.
     */
    public static divideAndRoundToFixed(value: number, divisor: number, fractionDigits: number = 1): string
    {
        if (divisor === 0)
        {
            return "";
        }

        return (value / divisor).toFixed(fractionDigits);
    }

    /**
     * Extracts the numeric value from a string.
     *
     * @param fee The string containing the numeric value.
     * @returns The numeric value.
     */
    public static extractNumericValue(fee: string): number
    {
        const match: RegExpMatchArray = fee.match(/\d+(\.\d+)?/);

        return match ? parseFloat(match[0]) : 0;
    }
}
