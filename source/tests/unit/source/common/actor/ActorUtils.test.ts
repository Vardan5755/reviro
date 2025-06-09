import {ActorUtils} from '@common/actor/ActorUtils';
import Role from "@config/db/models/Role";
import Group from "@config/db/models/Group";
import {
    PermissionServiceImpl
} from "@modules/auth-service/role-management/services/permissions/impl/PermissionsServiceImpl";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {JwtConstants} from "@modules/auth-service/authorization/verify/jwt/io/JwtConstants";
import {LoggedInUser} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";

jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("@modules/auth-service/role-management/services/permissions/impl/PermissionsServiceImpl");

describe('ActorUtils.fetchActorWithPermissions', (): void => {
    const mockFetchFn = jest.fn();
    const mockFetchAllPages = PaginationUtils.fetchAllPages as jest.Mock;
    const mockPermissionServiceInstance = {
        fetchAll: jest.fn()
    };

    beforeEach((): void => {
        jest.clearAllMocks();
        (PermissionServiceImpl.getInstance as jest.Mock).mockReturnValue(mockPermissionServiceInstance);
    });

    it('returns actor without permissions if no roles or groups', async (): Promise<void> => {
        const actor = {id: 'actor1', roles: [], groups: []};
        mockFetchFn.mockResolvedValueOnce(actor);

        const result: LoggedInUser = await ActorUtils.fetchActorWithPermissions(mockFetchFn, 'actor1');

        expect(mockFetchFn).toHaveBeenCalledWith('actor1', {
            include: [
                Role,
                {model: Group, include: [Role]}
            ]
        });
        expect(result).toEqual(actor);
        expect(mockFetchAllPages).not.toHaveBeenCalled();
    });

    it('fetches permissions for direct roles only', async (): Promise<void> => {
        const actor = {
            id: 'actor2',
            roles: [{role_id: 'r1'}, {role_id: 'r2'}],
            groups: []
        };
        mockFetchFn.mockResolvedValueOnce(actor);

        const permissions: { name: string }[] = [
            {name: 'perm1'},
            {name: 'perm2'},
            {name: 'perm1'}
        ];
        mockPermissionServiceInstance.fetchAll.mockResolvedValueOnce({
            results: permissions,
            pagination: {total: permissions.length}
        });

        mockFetchAllPages.mockImplementation(async (fn): Promise<any> => {
            const paginatedResult: any = await fn({page: 1, limit: 10});
            return paginatedResult.results;
        });

        const result: LoggedInUser = await ActorUtils.fetchActorWithPermissions(mockFetchFn, 'actor2');

        expect(mockPermissionServiceInstance.fetchAll).toHaveBeenCalledWith(
            {page: 1, limit: 10},
            {
                attributes: [JwtConstants.ATTRIBUTES.NAME],
                include: [
                    {
                        model: Role,
                        attributes: [],
                        where: {role_id: ['r1', 'r2']},
                        through: {attributes: []}
                    }
                ]
            }
        );
        expect(result.permissions).toEqual(['perm1', 'perm2']);
        expect(result.id).toBe(actor.id);
    });


    it('fetches permissions for roles from groups and direct roles, removes duplicates', async (): Promise<void> => {
        const actor = {
            id: 'actor3',
            roles: [{role_id: 'r1'}],
            groups: [
                {
                    roles: [{role_id: 'r2'}, {role_id: 'r3'}]
                },
                {
                    roles: [{role_id: 'r2'}]
                }
            ]
        };
        mockFetchFn.mockResolvedValueOnce(actor);

        const permissions: { name: string }[] = [
            {name: 'perm1'},
            {name: 'perm2'},
            {name: 'perm3'}
        ];
        mockPermissionServiceInstance.fetchAll.mockResolvedValueOnce({
            results: permissions,
            pagination: {total: permissions.length}
        });

        mockFetchAllPages.mockImplementation(async (fn): Promise<any> => {
            const paginatedResult: any = await fn({page: 1, limit: 10});
            return paginatedResult.results;
        });

        const result: LoggedInUser = await ActorUtils.fetchActorWithPermissions(mockFetchFn, 'actor3');

        expect(mockPermissionServiceInstance.fetchAll).toHaveBeenCalledWith(
            {page: 1, limit: 10},
            {
                attributes: [JwtConstants.ATTRIBUTES.NAME],
                include: [
                    {
                        model: Role,
                        attributes: [],
                        where: {role_id: ['r1', 'r2', 'r3']},
                        through: {attributes: []}
                    }
                ]
            }
        );

        expect(result.permissions.sort()).toEqual(['perm1', 'perm2', 'perm3']);
        expect(result.id).toBe(actor.id);
    });

    it('returns actor with empty permissions if no permissions found', async (): Promise<void> => {
        const actor = {
            id: 'actor4',
            roles: [{role_id: 'r1'}],
            groups: []
        };
        mockFetchFn.mockResolvedValueOnce(actor);

        mockPermissionServiceInstance.fetchAll.mockResolvedValueOnce({
            results: [],
            pagination: {total: 0}
        });
        mockFetchAllPages.mockImplementation(async (fn): Promise<any> => {
            const paginatedResult: any = await fn({page: 1, limit: 10});
            return paginatedResult.results;
        });

        const result: LoggedInUser = await ActorUtils.fetchActorWithPermissions(mockFetchFn, 'actor4');

        expect(result.permissions).toEqual([]);
    });
});
