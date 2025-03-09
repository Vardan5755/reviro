import { IById } from "@common/io/ICustomService";
import {
    IGroup
} from "@modules/auth-service/authorization/authorize/io/IGroup";
import {
    GroupService
} from "@modules/auth-service/role-management/services/groups/GroupService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("GroupService", (): void =>
{
    let groupService: GroupService;
    let result: IGroup;

    const group = {
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable:true,
        roles: [
            {
                role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "",
                is_editable:true,
                created_at: 0,
                updated_at: 0
            }
        ]
    };

    const createdGroup: IGroup = {
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable:true,
        roles: [
            {
                role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
        groupService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as GroupService;
    });

    describe("create", (): void =>
    {
        it("should create a group successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(createdGroup);

            result = await groupService.create(group);

            expect(result).toEqual(createdGroup);
            expect(mockCreate).toHaveBeenCalledWith(group);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a group successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(createdGroup);

            result = await groupService.update(group);

            expect(result).toEqual(createdGroup);
            expect(mockUpdate).toHaveBeenCalledWith(group);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a group by id", async (): Promise<void> =>
        {
            mockFetchById.mockResolvedValue(createdGroup);

            result = await groupService.fetchById(params);

            expect(result).toEqual(createdGroup);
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
            const paginatedResult: IPaginatedResult<IGroup> = {
                data: [createdGroup],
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

            const result: IPaginatedResult<IGroup> = await groupService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
