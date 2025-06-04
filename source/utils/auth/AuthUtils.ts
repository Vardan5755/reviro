import { IRoleTypes } from "@config/init/auth/AuthData";
import { BadRequestError } from "@errors/BadRequestError";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IUser } from "@modules/user-service/services/io/IUser";

/**
 * Utility class for authentication.
 */
export class AuthUtils
{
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
     * Checks if the user is a child account.
     * @param user - The user to check.
     * @returns True if the user is a child account, false otherwise.
     * @throws BadRequestError if the user account info is not provided.
     */
    public static isChildAccount(user: IUser | IUserProfile): boolean
    {
        if (!user)
        {
            throw new BadRequestError(BadRequestError.INVALID_REQUEST, "User account info is required to check child account status.");
        }

        return !!user.parent_id;
    }

    /**
     * Checks if the verified user is a direct child account of the target user.
     *
     * @param verifiedUser - The verified user profile.
     * @param targetUser - The target user to check against.
     * @returns True if the verified user is a direct child account of the target user, false otherwise.
     * @throws BadRequestError if either verifiedUser or targetUser is not provided.
     */
    public static isDirectChildAccount(verifiedUser: IUserProfile, targetUser: IUser): boolean
    {
        if (!verifiedUser || !targetUser)
        {
            throw new BadRequestError(BadRequestError.INVALID_REQUEST, "Both verified user and target user are required to check direct child account status.");
        }

        return verifiedUser.parent_id === targetUser.user_id;
    }

    /**
     * Checks if the verified user is a direct parent account of the target user.
     *
     * @param verifiedUser - The verified user profile.
     * @param targetUser - The target user to check against.
     * @returns True if the verified user is a direct parent account of the target user, false otherwise.
     * @throws BadRequestError if either verifiedUser or targetUser is not provided.
     */
    public static isDirectParentAccount(verifiedUser: IUserProfile, targetUser: IUser): boolean
    {
        if (!verifiedUser || !targetUser)
        {
            throw new BadRequestError(BadRequestError.INVALID_REQUEST, "Both verified user and target user are required to check direct parent account status.");
        }

        return targetUser.parent_id === verifiedUser.id;
    }

    /**
     * Checks if the user can update another user.
     *
     * @param verifiedUser - The user who is trying to update.
     * @param targetUser - The user to be updated.
     * @returns True if the user can update the target user, false otherwise.
     */
    public static canUpdateUser(verifiedUser: IUserProfile, targetUser: IUser): boolean
    {
        const isSelf: boolean = verifiedUser.id === targetUser.user_id;
        const isAdmin: boolean = !AuthUtils.isNotInternalAdmin(verifiedUser);
        const isDirectChild: boolean = AuthUtils.isDirectChildAccount(verifiedUser, targetUser);
        const isDirectParent: boolean = AuthUtils.isDirectParentAccount(verifiedUser, targetUser);

        if (isSelf)
        {
            return true;
        }

        if (isAdmin)
        {
            return true;
        }

        if (isDirectChild)
        {
            return false;
        }

        return isDirectParent;
    }
}
