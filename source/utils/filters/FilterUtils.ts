/**
 * FilterUtils.ts
 *
 * Utils for filtering objects.
 */
export class FilterUtils
{
    /**
     * Filters out all null and undefined values from the given object.
     *
     * @param params - The object to filter.
     * @returns The filtered object.
     */
    public static filterValidObjectValues: (params: Record<string, any>) => Record<string, string> = (params: Record<string, any>): Record<string, string> =>
    {
        return Object.fromEntries(
            Object.entries(params).filter(([
                _,
                value
            ]): boolean => value !== null && value !== undefined)
        );
    };
}
