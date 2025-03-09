import { IById } from "@common/io/ICustomService";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import {
    RoleService
} from "@modules/auth-service/role-management/services/roles/RoleService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("RoleService", (): void =>
{
    let roleService: RoleService;
    let result: IRole;

    const role = {
        role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        is_editable:true,
        permissions: [
            {
                permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "",
                is_editable:true,
                created_at: 0,
                updated_at: 0
            }
        ]
    };

    const createdRole: IRole = {
        role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable:true,
        permissions: [
            {
                permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "",
                is_editable:true,
                created_at: 0,
                updated_at: 0
            }
        ],
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = { id: "123" };

    beforeEach((): void =>
    {
        roleService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as RoleService;
    });

    describe("create", (): void =>
    {
        it("should create a role successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(createdRole);

            result = await roleService.create(role);

            expect(result).toEqual(createdRole);
            expect(mockCreate).toHaveBeenCalledWith(role);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a role successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(createdRole);

            result = await roleService.update(role);

            expect(result).toEqual(createdRole);
            expect(mockUpdate).toHaveBeenCalledWith(role);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a role by id", async (): Promise<void> =>
        {
            mockFetchById.mockResolvedValue(createdRole);

            result = await roleService.fetchById(params);

            expect(result).toEqual(createdRole);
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
            const paginatedResult: IPaginatedResult<IRole> = {
                data: [createdRole],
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

            const result: IPaginatedResult<IRole> = await roleService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
