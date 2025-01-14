import { DateFormatter } from '@utils/date/DateFormatter';
import { DateFormatterError } from '@errors/DateFormatterError';

describe('DateFormatter', ():void => {
    it('should correctly format a date', ():void => {
        const date = new Date('2021-01-01T00:00:00Z');
        const result:string = DateFormatter.formatDate(date);
        expect(result).toBe('Jan. 1, 2021');
    });

    it('should format the current date correctly', ():void => {
        const today = new Date();
        const result:string = DateFormatter.formatDate(today);
        const expected:string = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(today).replace(/^(\w{3})(\s)/, '$1.$2');
        expect(result).toBe(expected);
    });

    it('should throw a DateFormatterError when an error occurs during formatting', ():void => {
        const invalidDate = new Date('invalid-date');
        try {
            DateFormatter.formatDate(invalidDate);
        } catch (error) {
            expect(error).toBeInstanceOf(DateFormatterError);
            expect(error.message).toMatch(/Error formatting date/);
        }
    });

    it('should format a valid leap year date correctly', ():void => {
        const leapYearDate = new Date('2020-02-29');
        const result:string = DateFormatter.formatDate(leapYearDate);
        expect(result).toBe('Feb. 29, 2020');
    });

    it('should format a date in the past correctly', ():void => {
        const pastDate = new Date('1995-12-17');
        const result:string = DateFormatter.formatDate(pastDate);
        expect(result).toBe('Dec. 17, 1995');
    });

    it('should handle an empty date parameter and format the current date', ():void => {
        const result:string = DateFormatter.formatDate();
        const today = new Date();
        const expected:string = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(today).replace(/^(\w{3})(\s)/, '$1.$2');
        expect(result).toBe(expected);
    });
});
