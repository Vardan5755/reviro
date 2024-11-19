import { AuthorizationError } from "@errors/AuthorizationError";
import { ServerError } from "@errors/ServerError";
import {
    AuthConstants
} from "@modules/authentication-management-service/controllers/io/AuthConstants";
import { IAuthorizedData } from "@utils/http/io/IAuthorizedData";
import { IUser } from "../../../user-management-service/services/io/IUser";
import { IGroup } from "./io/IGroup";
import { IPermission, IPermissionCheck } from "./io/IPermission";
import { IRole } from "./io/IRole";
import { LoggedInUser } from "./io/IVerifiedRequest";

/**
 * Class representing the authorization service.
 */
export class Authorize
{
    /**
     * Authorizes the user based on the provided permissions.
     *
     * @param needAny - The permissions that the user can have.
     * @param needAll - The permissions that the user needs to have.
     * @param user - The user to authorize.
     * @returns A middleware function that authorizes the user.
     */
    public static authorize({
        needAny = [],
        needAll = []
    }: IPermissionCheck, user: LoggedInUser): IAuthorizedData
    {
        let authorizedFor: IAuthorizedData;

        try
        {
            const permissions: string[] = this.getUserPermissions(user);

            authorizedFor = this.checkPermissions(user, permissions, needAny, needAll);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error while checking permissions: ${error.message}`);
        }

        return authorizedFor;
    };

    /**
     * Checks the permissions of the user.
     *
     * @param user - The user to check the permissions of.
     * @param grantedPermissions - The permissions granted to the user.
     * @param anyPermissions - The permissions that the user can have.
     * @param allPermissions - The permissions that the user needs to have.
     */
    private static checkPermissions: (user: LoggedInUser, grantedPermissions: string[], anyPermissions: string[], allPermissions: string[]) => IAuthorizedData = (user: LoggedInUser, grantedPermissions: string[], anyPermissions: string[], allPermissions: string[]) =>
    {
        const authorizedFor: IAuthorizedData = {
            granted_all: [],
            granted_self: [],
            verified_user_id: user["user_id"] || user["customer_id"] || user["reviewer_id"],
            username: user.email
        };

        const missingAllPermissions: string[] = allPermissions.filter((permission: string): boolean => !grantedPermissions.includes(permission));

        const missingAnyPermissions: string[] = anyPermissions.reduce((missing, action) =>
        {
            if (grantedPermissions.includes(action))
            {
                if (action.includes(AuthConstants.SELF))
                {
                    authorizedFor.granted_self.push(action);
                }
                else
                {
                    authorizedFor.granted_all.push(action);
                }
            }
            else
            {
                missing.push(action);
            }

            return missing;
        }, [] as string[]);

        const missingPermissions: string[] = [
            ...missingAllPermissions,
            ...missingAnyPermissions
        ];

        if (missingPermissions.length > 0 && authorizedFor.granted_all.length === 0 && authorizedFor.granted_self.length === 0)
        {
            throw new AuthorizationError(AuthorizationError.NEED_PERMISSION, `Not authorized for this actions [${missingPermissions}].`);
        }

        return authorizedFor;
    };

    /**
     * Gets the permissions of the user.
     *
     * @param user - The user to get the permissions of.
     * @returns The permissions of the user.
     */
    private static getUserPermissions: (user: LoggedInUser) => string[] = (user: IUser): string[] =>
    {
        const userPermissions: string[] = user.roles.flatMap((role: IRole): string[] => role.permissions.map((perm: IPermission): string => perm.name));
        const groupPermissions: string[] = user.groups.flatMap((group: IGroup): string[] => group.roles.flatMap((role: IRole): string[] => role.permissions.map((perm: IPermission): string => perm.name)));

        return [
            ...new Set([
                ...userPermissions,
                ...groupPermissions
            ])
        ];
    };
}
