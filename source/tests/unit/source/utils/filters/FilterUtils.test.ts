import { FilterUtils } from '@utils/filters/FilterUtils';

describe('FilterUtils', () => {

    let result:Record<string, string>;

        it('should return an empty object when input is empty', () => {
            result = FilterUtils.filterValidObjectValues({});
            expect(result).toEqual({});
        });

        it('should return the same object when all values are valid', () => {
            const input = { key1: 'value1', key2: 123, key3: true };
            result = FilterUtils.filterValidObjectValues(input);
            expect(result).toEqual(input);
        });

        it('should remove null values', () => {
            const input = { key1: 'value1', key2: null, key3: 'value3' };
            const expected = { key1: 'value1', key3: 'value3' };
            result = FilterUtils.filterValidObjectValues(input);
            expect(result).toEqual(expected);
        });

        it('should remove undefined values', () => {
            const input = { key1: 'value1', key2: undefined, key3: 'value3' };
            const expected = { key1: 'value1', key3: 'value3' };
            result = FilterUtils.filterValidObjectValues(input);
            expect(result).toEqual(expected);
        });

        it('should remove both null and undefined values', () => {
            const input = { key1: 'value1', key2: null, key3: undefined, key4: 'value4' };
            const expected = { key1: 'value1', key4: 'value4' };
            result = FilterUtils.filterValidObjectValues(input);
            expect(result).toEqual(expected);
        });

        it('should handle objects with only null or undefined values', () => {
            const input = { key1: null, key2: undefined };
            result = FilterUtils.filterValidObjectValues(input);
            expect(result).toEqual({});
        });
});
