import { NumberFormatter } from '@utils/formatter/number/NumberFormatter';
import Decimal from 'decimal.js';

describe('NumberFormatter', ():void => {

    describe('toDecimal', ():void => {
        it('should format the number to the specified decimal places with default rounding mode', ():void => {
            const result:number = NumberFormatter.toDecimal(10.123456, 2);
            expect(result).toBe(10.12);
        });

        it('should format the number to the specified decimal places with custom rounding mode', ():void => {
            const result:number = NumberFormatter.toDecimal(10.126456, 2, Decimal.ROUND_DOWN);
            expect(result).toBe(10.12);
        });

        it('should round correctly with ROUND_HALF_UP rounding mode (default)', ():void => {
            const result:number = NumberFormatter.toDecimal(10.126456, 2);
            expect(result).toBe(10.13);
        });

        it('should handle negative values correctly', ():void => {
            const result:number = NumberFormatter.toDecimal(-10.126456, 2);
            expect(result).toBe(-10.13);
        });

        it('should handle zero correctly', ():void => {
            const result:number = NumberFormatter.toDecimal(0, 2);
            expect(result).toBe(0);
        });

        it('should handle large numbers correctly', ():void => {
            const result:number = NumberFormatter.toDecimal(1000000.123456, 3);
            expect(result).toBe(1000000.123);
        });
    });

    describe('extractNumericValue', ():void => {
        it('should extract numeric value from a string containing numbers', ():void => {
            const result:number = NumberFormatter.extractNumericValue('The price is 123.45 dollars');
            expect(result).toBe(123.45);
        });

        it('should handle strings with only integers', ():void => {
            const result:number = NumberFormatter.extractNumericValue('The price is 100 dollars');
            expect(result).toBe(100);
        });

        it('should return 0 when no numeric value is found', ():void => {
            const result:number = NumberFormatter.extractNumericValue('No number here');
            expect(result).toBe(0);
        });

        it('should handle strings with negative numbers', ():void => {
            const result:number = NumberFormatter.extractNumericValue('The price is -45.67 dollars');
            expect(result).toBe(45.67);
        });

        it('should handle strings with leading and trailing spaces correctly', ():void => {
            const result:number = NumberFormatter.extractNumericValue('  Price: 99.99  ');
            expect(result).toBe(99.99);
        });

        it('should handle scientific notation in strings', ():void => {
            const result:number = NumberFormatter.extractNumericValue('The value is 1.23e4');
            expect(result).toBe(1.23);
        });
    });

});
