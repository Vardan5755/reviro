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
     * @param filterEmptyStrings - Whether to filter out empty strings as well. Defaults to true.
     * @returns The filtered object.
     */
    public static filterValidObjectValues<T extends Record<string, any>>(
        params: Partial<T>,
        filterEmptyStrings: boolean = false
    ): Partial<T>
    {
        return Object.fromEntries(
            Object.entries(params).filter(([
                _,
                value
            ]): boolean=>
            {
                if (value === null || value === undefined)
                {
                    return false;
                }

                return !(filterEmptyStrings && value === "");
            })
        ) as Partial<T>;
    }
}
