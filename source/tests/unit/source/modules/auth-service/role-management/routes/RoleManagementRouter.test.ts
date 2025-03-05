import { RoleManagementRouter } from "@modules/auth-service/role-management/routes/RoleManagementRouter";
import { InstantiationError } from "@errors/InstantiationError";
import { PermissionRouter } from "@modules/auth-service/role-management/routes/permission/PermissionRouter";
import { GroupRouter } from "@modules/auth-service/role-management/routes/groups/GroupRouter";
import { RoleRouter } from "@modules/auth-service/role-management/routes/roles/RoleRouter";

jest.mock("express", () =>
{
    const mockRouterInstance = {
        route: jest.fn(() => ({
            all: jest.fn(),
            get: jest.fn(),
            post: jest.fn()
        })),
        get: jest.fn(),
        use: jest.fn(),
        post: jest.fn()
    };

    return {
        Router: jest.fn(() => mockRouterInstance),
        __mockRouterInstance: mockRouterInstance
    };
});

jest.mock("@modules/auth-service/role-management/routes/groups/GroupRouter", () => ({
    GroupRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/auth-service/role-management/routes/permission/PermissionRouter", () => ({
    PermissionRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/auth-service/role-management/routes/roles/RoleRouter", () => ({
    RoleRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("RoleManagementRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void =>
    {
        expect((): RoleManagementRouter => new RoleManagementRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): RoleManagementRouter => new RoleManagementRouter((): void =>
        {
        })).toThrow(
            "Error: Instantiation failed: Use RoleManagementRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void =>
    {
        RoleManagementRouter.getInstance();
        const permissionRouterInstance: PermissionRouter = PermissionRouter.getInstance();
        const groupRouterInstance: GroupRouter = GroupRouter.getInstance();
        const roleRouterInstance: RoleRouter = RoleRouter.getInstance();

        permissionRouterInstance.getRouter();
        groupRouterInstance.getRouter();
        roleRouterInstance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/group", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/role", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/permission", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void =>
    {
        const instance1: RoleManagementRouter = RoleManagementRouter.getInstance();
        const instance2: RoleManagementRouter = RoleManagementRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});
