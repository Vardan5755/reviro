import { IById } from "@common/io/ICustomService";
import {
    IPermission
} from "@modules/auth-service/authorization/authorize/io/IPermission";
import {
    PermissionService
} from "@modules/auth-service/role-management/services/permissions/PermissionService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("PermissionService", (): void =>
{
    let permissionService: PermissionService;
    let result: IPermission;

    const permission = {
        permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable:true
    };

    const createdPermission: IPermission = {
        permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable:true,
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = { id: "123" };

    beforeEach((): void =>
    {
        permissionService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as PermissionService;
    });

    describe("create", (): void =>
    {
        it("should create a permission successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(createdPermission);

            result = await permissionService.create(permission);

            expect(result).toEqual(createdPermission);
            expect(mockCreate).toHaveBeenCalledWith(permission);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a permission successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(createdPermission);

            result = await permissionService.update(permission);

            expect(result).toEqual(createdPermission);
            expect(mockUpdate).toHaveBeenCalledWith(permission);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a permission by id", async (): Promise<void> =>
        {
            mockFetchById.mockResolvedValue(createdPermission);

            result = await permissionService.fetchById(params);

            expect(result).toEqual(createdPermission);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all ngos" +
            " with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<IPermission> = {
                data: [createdPermission],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchAll.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<IPermission> = await permissionService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
