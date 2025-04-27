import { Model } from "sequelize-typescript";
import { ModelStatic } from "sequelize";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ValidationError } from "@errors/ValidationError";
import { ServerError } from "@errors/ServerError";
import { Attributes, NonNullFindOptions } from "sequelize/types/model";

/**
 * Utility class for user-related operations.
 */
export class UserUtils
{
    /**
     * Checks if an email already exists in the database.
     *
     * @param model - The model to check against.
     * @param email - The email to check for.
     * @param resource - The resource type (e.g., USER, CUSTOMER).
     * @param filters - Additional filters to apply when checking for existing emails.
     * @throws ValidationError if the email already exists.
     */
    public static async checkEmailExists<T extends Model>(
        model: ModelStatic<T>,
        email: string,
        resource: ResourceTypes,
        filters: {} = {}
    ): Promise<void>
    {
        let existing: T;

        try
        {
            const where = { where: { email, ...filters } } as unknown as NonNullFindOptions<Attributes<T>>;
            existing = await model.findOne(where);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find ${resource} with email ${email}, error: ${error.message}`);
        }

        if (existing)
        {
            throw new ValidationError(ValidationError.DUPLICATE_ENTRY, `${resource} with email ${email} already exists`, ["email"],
                {
                    resource,
                    conflicts: [email]
                }
            );
        }
    }
}
