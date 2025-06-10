import { Includeable, Model, ModelStatic } from "sequelize";

/**
 * Utility class for handling options related to Sequelize includes.
 */
export class OptionsUtils
{
    /**
     * Normalizes the include parameter to always return an array of Includeable.
     *
     * @param include - The include parameter which can be a single Includeable or an array of Incurables.
     * @returns An array of Includeable.
     */
    public static normalizeInclude(include?: Includeable | Includeable[]): Includeable[]
    {
        if (!include)
        {
            return [];
        }

        return Array.isArray(include) ? include : [include];
    }

    /**
     * Deduplicates the includes by their model names.
     *
     * @param includes - An array of Includeable to deduplicate.
     * @returns An array of Includeable with duplicates removed based on model names.
     */
    public static deduplicateIncludes(includes: Includeable[]): Includeable[]
    {
        const seen = new Set<string>();

        return includes.filter((include: Includeable): boolean =>
        {
            if (this.isModelInclude(include))
            {
                const modelName: string = include.model.name;

                if (seen.has(modelName))
                {
                    return false;
                }

                seen.add(modelName);

                return true;
            }

            return true;
        });
    }

    public static isModelInclude(include: Includeable): include is { model: ModelStatic<Model> }
    {
        return typeof include === "object" && include !== null && "model" in include && !!(include as any).model?.name;
    }
}

