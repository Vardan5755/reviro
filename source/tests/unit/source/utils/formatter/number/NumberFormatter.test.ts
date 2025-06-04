import {NumberFormatter} from "@utils/formatter/number/NumberFormatter";
import Decimal from "decimal.js";

describe("NumberFormatter", (): void => {
    let result: number;

    describe("toDecimal", (): void => {
        it("should format the number to the specified decimal places with default rounding mode", (): void => {
            result = NumberFormatter.toDecimal(10.123456, 2);
            expect(result).toBe(10.12);
        });

        it("should format the number to the specified decimal places with custom rounding mode", (): void => {
            result = NumberFormatter.toDecimal(10.126456, 2, Decimal.ROUND_DOWN);
            expect(result).toBe(10.12);
        });

        it("should round correctly with ROUND_HALF_UP rounding mode (default)", (): void => {
            result = NumberFormatter.toDecimal(10.126456, 2);
            expect(result).toBe(10.13);
        });

        it("should handle negative values correctly", (): void => {
            result = NumberFormatter.toDecimal(-10.126456, 2);
            expect(result).toBe(-10.13);
        });

        it("should handle zero correctly", (): void => {
            result = NumberFormatter.toDecimal(0, 2);
            expect(result).toBe(0);
        });

        it("should handle large numbers correctly", (): void => {
            result = NumberFormatter.toDecimal(1000000.123456, 3);
            expect(result).toBe(1000000.123);
        });
    });

    describe("divideAndRoundToFixed", (): void => {
        it("should divide the value by the divisor and round to default fraction digits (1)", (): void => {
            const result = NumberFormatter.divideAndRoundToFixed(10, 4);
            expect(result).toBe("2.5");
        });

        it("should divide the value by the divisor and round to custom fraction digits", (): void => {
            const result = NumberFormatter.divideAndRoundToFixed(10, 3, 3);
            expect(result).toBe("3.333");
        });

        it("should return empty string if divisor is 0", (): void => {
            const result = NumberFormatter.divideAndRoundToFixed(10, 0);
            expect(result).toBe("");
        });

        it("should handle negative values correctly", (): void => {
            const result = NumberFormatter.divideAndRoundToFixed(-10, 4, 2);
            expect(result).toBe("-2.50");
        });

        it("should return '0.00' when value is 0", (): void => {
            const result = NumberFormatter.divideAndRoundToFixed(0, 4, 2);
            expect(result).toBe("0.00");
        });
    });


    describe("extractNumericValue", (): void => {
        it("should extract numeric value from a string containing numbers", (): void => {
            result = NumberFormatter.extractNumericValue("The price is 123.45 dollars");
            expect(result).toBe(123.45);
        });

        it("should handle strings with only integers", (): void => {
            result = NumberFormatter.extractNumericValue("The price is 100 dollars");
            expect(result).toBe(100);
        });

        it("should return 0 when no numeric value is found", (): void => {
            result = NumberFormatter.extractNumericValue("No number here");
            expect(result).toBe(0);
        });

        it("should handle strings with negative numbers", (): void => {
            result = NumberFormatter.extractNumericValue("The price is -45.67 dollars");
            expect(result).toBe(45.67);
        });

        it("should handle strings with leading and trailing spaces correctly", (): void => {
            result = NumberFormatter.extractNumericValue("  Price: 99.99  ");
            expect(result).toBe(99.99);
        });

        it("should handle scientific notation in strings", (): void => {
            result = NumberFormatter.extractNumericValue("The value is 1.23e4");
            expect(result).toBe(1.23);
        });
    });
});
