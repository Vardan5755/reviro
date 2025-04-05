import {DateUtils} from '@utils/date/DateUtils';
import {DatePriority} from "@utils/date/io/IDateUtils";

describe('DateUtils', (): void => {
    const oneDayMs: number = 24 * 60 * 60 * 1000;

    describe('DateUtils.calculatePriorityInRange', (): void => {
        const oneDayMs: number = 24 * 60 * 60 * 1000;

        it('should return "Overdue" for a past date', (): void => {
            const pastDate: number = Date.now() - oneDayMs;
            expect(DateUtils.calculatePriorityInRange(pastDate)).toBe("Overdue");
        });

        it('should return "1-7 days" for a date 3 days from now', (): void => {
            const date: number = Date.now() + 3 * oneDayMs;
            expect(DateUtils.calculatePriorityInRange(date)).toBe(DatePriority.HIGH);
        });

        it('should return "8-14 days" for a date 10 days from now', (): void => {
            const date: number = Date.now() + 10 * oneDayMs;
            expect(DateUtils.calculatePriorityInRange(date)).toBe(DatePriority.MEDIUM);
        });

        it('should return "14+ days" for a date 20 days from now', (): void => {
            const date: number = Date.now() + 20 * oneDayMs;
            expect(DateUtils.calculatePriorityInRange(date)).toBe("14+ days");
        });
    });

    it('should return "Overdue" for a past date', (): void => {
        const pastDate: number = Date.now() - oneDayMs;
        expect(DateUtils.calculatePriority(pastDate)).toBe(DatePriority.OVERDUE);
    });

    it('should return "1-7 days" for a date 3 days from now', (): void => {
        const date: number = Date.now() + 3 * oneDayMs;
        expect(DateUtils.calculatePriority(date)).toBe(DatePriority.HIGH);
    });

    it('should return "8-14 days" for a date 10 days from now', (): void => {
        const date: number = Date.now() + 10 * oneDayMs;
        expect(DateUtils.calculatePriority(date)).toBe(DatePriority.MEDIUM);
    });

    it('should return "15-30 days" for a date 20 days from now', (): void => {
        const date: number = Date.now() + 20 * oneDayMs;
        expect(DateUtils.calculatePriority(date)).toBe(DatePriority.LOW);
    });

    it('should return "30+ days" for a date 40 days from now', (): void => {
        const date: number = Date.now() + 40 * oneDayMs;
        expect(DateUtils.calculatePriority(date)).toBe(DatePriority.LOW);
    });
});
