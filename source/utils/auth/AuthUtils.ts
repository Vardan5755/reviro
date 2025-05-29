import { Constants } from "@common/io/Constants";
import { IRoleTypes } from "@config/init/auth/AuthData";
import { BadRequestError } from "@errors/BadRequestError";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import joi, { StringSchema } from "joi";

/**
 * Utility class for authentication.
 */
export class AuthUtils
{
    /**
     * Partner ID schema for validating the partner ID of a user.
     * @param user
     */
    public static partnerIdSchema: StringSchema = joi.string().custom((value, helpers) =>
    {
        if (Constants.MATCHERS.UUID_V4.test(value) || value === Constants.INTERNAL_PARTNER_ID)
        {
            return value;
        }

        return helpers.error("any.invalid", { value });
    }).messages({
        "any.invalid": "\"partner_id\" must be a valid UUID or admin-UUID format"
    });

    /**
     *  Filters out items that the user does not have permission to edit.
     *
     * @param items - The items to filter.
     * @param user - The user to check the permissions of.
     * @param callback - A callback function to further filter the items.
     * @returns The filtered items.
     */
    public static filterRestrictedData<T extends { is_editable?: boolean }>(
        items: T[] | undefined,
        user: IUserProfile,
        callback: (items: T[]) => T[]
    ): T[]
    {
        if (!items)
        {
            return [];
        }

        if (AuthUtils.hasTechSuperAdminRole(user))
        {
            return items;
        }

        return callback(items);
    }

    /**
     * Checks if the user has the TechSuperAdmin role.
     *
     * @param user - The user to check the permissions of.
     * @returns True if the user has the TechSuperAdmin role, false otherwise
     * @throws AuthorizationError if the user does not have the TechSuperAdmin role.
     */
    private static hasTechSuperAdminRole(user?: IUserProfile): boolean
    {
        if (!user)
        {
            return false;
        }

        return (
            user.roles?.some((role: IRole): boolean => role.name === IRoleTypes.TechSuperAdmin) ||
            user.groups?.some((group: IGroup): boolean => group.roles?.some((role: IRole): boolean => role.name === IRoleTypes.TechSuperAdmin))
        );
    }

    /**
     * Checks if the user is an internal admin.
     * @param user
     * @returns True if the user is an internal admin, false otherwise.
     * @throws BadRequestError if the user profile is not provided.
     */
    public static isNotInternalAdmin(user: IUserProfile): boolean
    {
        if (!user)
        {
            throw new BadRequestError(BadRequestError.INVALID_REQUEST, "User profile is required to check admin status.");
        }

        return !!user.partner_id;
    }

    /**
     * Gets the effective partner ID for a user.
     * @param user
     */
    public static getEffectivePartnerId(user: IUserProfile): string
    {
        if (!AuthUtils.isNotInternalAdmin(user))
        {
            return Constants.INTERNAL_PARTNER_ID;
        }

        if (user?.partner_id)
        {
            return user.partner_id;
        }

        throw new BadRequestError(BadRequestError.INVALID_REQUEST, "Cannot determine partner context for user.");
    }
}
