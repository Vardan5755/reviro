import { LoggedInUser } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { FindOptions } from "sequelize";
import Role from "@config/db/models/Role";
import Group from "@config/db/models/Group";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IPermission } from "@modules/auth-service/authorization/authorize/io/IPermission";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { IPaginatedResult, IPaginationParams } from "@utils/pagination/app/io/IPagination";
import {
    PermissionServiceImpl
} from "@modules/auth-service/role-management/services/permissions/impl/PermissionsServiceImpl";
import { JwtConstants } from "@modules/auth-service/authorization/verify/jwt/io/JwtConstants";

/**
 * Utility class for actor-related operations such as fetching roles and permissions
 * for users, customers, reviewers, or any actor with roles and groups.
 */
export class ActorUtils
{
    /**
     * Fetches an actor (such as user, customer, or reviewer) along with their unique permission names.
     *
     * This method performs the following:
     * 1. Loads the actor by their ID along with directly assigned roles and group-assigned roles.
     * 2. Aggregates all unique role IDs from both sources.
     * 3. Fetches all permissions associated with those roles using paginated queries.
     * 4. Returns the actor object extended with a `permissions` array containing unique permission names.
     *
     * @template T - A type extending `LoggedInUser` representing the actor model
     *
     * @param fetchFn - A function that takes an actor ID and Sequelize `FindOptions`, and returns the actor instance.
     *                  Example: `(id, options) => UserModel.findByPk(id, options)`
     * @param actorId - The ID of the actor to fetch.
     *
     * @returns A Promise resolving to the actor object including a `permissions` property with unique permission names.
     */
    public static async fetchActorWithPermissions<T extends LoggedInUser>(
        fetchFn: (id: string, options: FindOptions) => Promise<T>,
        actorId: string
    ): Promise<T>
    {
        const actor: T = await fetchFn(actorId, {
            include: [
                Role,
                {
                    model: Group,
                    include: [Role]
                }
            ]
        });

        const roles: IRole[] = actor.roles || [];
        const groups: IGroup[] = actor.groups || [];

        const directRoleIds: string[] = roles.map((role: IRole): string => role.role_id);
        const groupRoleIds: string[] = groups.flatMap((group: IGroup): string[] => (group.roles || []).map((role: IRole): string => role.role_id));

        const allRoleIds: string[] = [
            ...new Set([
                ...directRoleIds,
                ...groupRoleIds
            ])
        ];

        if (allRoleIds.length === 0)
        {
            return actor;
        }

        const permissions: IPermission[] = await PaginationUtils.fetchAllPages((params: IPaginationParams): Promise<IPaginatedResult<IPermission>> =>
            PermissionServiceImpl.getInstance().fetchAll(params, {
                attributes: [JwtConstants.ATTRIBUTES.NAME],
                include: [
                    {
                        model: Role,
                        attributes: [],
                        where: { role_id: allRoleIds },
                        through: { attributes: [] }
                    }
                ]
            })
        );

        const permissionNames: string[] = permissions.map((permission: IPermission): string => permission.name);

        const uniquePermissionNames: string[] = [...new Set(permissionNames)];

        return {
            ...actor,
            permissions: uniquePermissionNames
        };
    }
}
