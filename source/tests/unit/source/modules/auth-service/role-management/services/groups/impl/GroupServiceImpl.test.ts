import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Group from '@config/db/models/Group';
import GroupRole from '@config/db/models/GroupRole';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IGroup, IGroupRequest} from '@modules/auth-service/authorization/authorize/io/IGroup';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {GroupService} from '@modules/auth-service/role-management/services/groups/GroupService';
import {GroupServiceImpl} from '@modules/auth-service/role-management/services/groups/impl/GroupServiceImpl';
import {GroupDataValidator} from '@modules/auth-service/role-management/services/groups/validator/GroupDataValidator';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {CacheKeys} from "@common/io/enum/CacheKeys";
import {RedisCacheUtils} from "../../../../../../../../../utils/cache/RedisCacheUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Group", () => {
    const group = {
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        label: "label",
        roles: [
            {
                role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "",
                created_at: 0,
                updated_at: 0
            }
        ],
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...group,
            dataValues: {
                ...group
            },
            toJSON: jest.fn().mockReturnValue({
                ...group
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...group
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...group
            })
        }),
        count: jest.fn().mockResolvedValue(0),
        destroy: jest.fn().mockReturnValue({
            group_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...group
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/GroupRole", () => {
    const group = {
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        role_id: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...group,
            dataValues: {
                ...group
            },
            toJSON: jest.fn().mockReturnValue({
                ...group
            })
        })
    };
});

jest.mock("@config/db/models/UserGroup", () => {
    const group = {
        user_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        created_at: Date.now(),
        updated_at: Date.now(),
        toJSON: jest.fn().mockReturnValue({
            user_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd"
        })
    };

    return {
        findAll: jest.fn().mockResolvedValue([group])
    };
});

jest.mock("@config/db/models/CustomerGroup", () => {
    const group = {
        user_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        created_at: Date.now(),
        updated_at: Date.now(),
        toJSON: jest.fn().mockReturnValue({
            user_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd"
        })
    };

    return {
        findAll: jest.fn().mockResolvedValue([group])
    };
});

jest.mock("@config/db/models/ReviewerGroup", () => {
    const group = {
        reviewer_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        created_at: Date.now(),
        updated_at: Date.now(),
        toJSON: jest.fn().mockReturnValue({
            reviewer_group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd"
        })
    };

    return {
        findAll: jest.fn().mockResolvedValue([group])
    };
});

jest.mock("@config/db/models/CustomerRole", () => {
    return {
        destroy: jest.fn().mockReturnValue({
            customer_role_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
    };
});

jest.mock("@config/db/models/ReviewerRole", () => {
    return {
        destroy: jest.fn().mockReturnValue({
            reviewer_role_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
    };
});

jest.mock("@config/db/models/UserRole", () => {
    return {
        destroy: jest.fn().mockReturnValue({
            user_role_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
    };
});

jest.mock("@config/db/PostgresManager", () => {
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            })
        }
    };
});

const createdGroup = {
    group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "John",
    description: "Doe",
    label: "label",
    is_editable: true,
    roles: [
        {
            role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "",
            is_editable: true,
            created_at: 0,
            updated_at: 0
        }
    ],
    created_at: Date.now(),
    updated_at: Date.now()
};

const serviceData: IServiceData = {
    verified_user: {
        id: "",
        access_token: "",
        image: "",
        login_type: "",
        first_name: "",
        last_name: "",
        email: "",
        created_at: 0,
        updated_at: 0
    }
};

describe("GroupServiceImpl", (): void => {
    let groupService: GroupServiceImpl;
    const errorMessage = "Database error";
    const body = {
        id: "1",
        name: "John",
        description: "Doe",
        label: "label",
        is_editable: true,
        roles: [
            {
                role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "",
                is_editable: true,
                created_at: 0,
                updated_at: 0
            }
        ]
    };
    const options = {};
    const redisInstance: RedisCacheUtils = RedisCacheUtils.getInstance()
    beforeEach((): void => {
        groupService = GroupServiceImpl.getInstance() as GroupServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: GroupService = GroupServiceImpl.getInstance();
            const instance2: GroupService = GroupServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): GroupServiceImpl => new GroupServiceImpl((): void => {
            }, undefined, redisInstance)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockGroup = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe"};

        const mockValidationResult = {
            error: null,
            value: mockGroup
        };

        const spy = jest.spyOn(GroupDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = groupService.validateOutput(mockGroup, ValidationTypes.SINGLE);

        expect(result).toEqual(mockGroup);

        expect(spy).toHaveBeenCalledWith(mockGroup);

        spy.mockRestore();
    });

    it("should throw a ServerError if role update fails", async (): Promise<void> => {
        const groupToUpdate = {
            update: jest.fn().mockResolvedValue(true),
            toJSON: jest.fn().mockReturnValue(createdGroup)
        };

        Group.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

        GroupRole.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

        await expect(groupService.update(body, options, serviceData as IServiceData)).rejects.toThrow(
            new ServerError(ServerError.INTERNAL, "Update group: Failed to get group: \"roles[0].name\" is not allowed to be empty")
        );
    });

    describe("create()", (): void => {
        const groupData: Partial<IGroupRequest> = {
            name: "Existing Group",
            description: "Test description",
            label: "Test label",
            roles: []
        };

        it("should create a group successfully", async (): Promise<void> => {
            jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);

            const result: IGroup = await groupService.create({
                ...createdGroup
            }, {}, serviceData);

            expect(Group.create).toHaveBeenCalled();

            expect(result).toEqual(createdGroup);
        });

        it("should throw an error if group creation fails", async (): Promise<void> => {
            const groupData: Partial<IGroup> = {group_id: "Test Company"};
            Group.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(groupService.create(groupData, {}, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw a ValidationError if group already exists", async (): Promise<void> => {
            jest.spyOn(Group, "count").mockResolvedValue(1);

            await expect(groupService.create(groupData, {}, serviceData)).rejects.toThrow(ValidationError);
            await expect(groupService.create(groupData, {}, serviceData)).rejects.toThrow("Group with name 'Existing Group' already exists.");
        });

        it("should throw a ServerError if retrieving the created group fails", async (): Promise<void> => {
            jest.spyOn(Group, "count").mockResolvedValue(0);

            const mockGroup = {group_id: 1, name: "New Group", description: "Test description", label: "Test label"};
            jest.spyOn(Group, "create").mockResolvedValue(mockGroup as unknown as Group);

            jest.spyOn(Group, "findByPk").mockRejectedValue(new Error("Failed to retrieve group"));

            await expect(groupService.create(groupData, {}, serviceData)).rejects.toThrow(ServerError);
            await expect(groupService.create(groupData, {}, serviceData)).rejects.toThrow("Create group: Failed to get group: Failed to retrieve group");
        });
    });

    describe("update()", (): void => {
        const groupToUpdate = {
            update: jest.fn().mockResolvedValue(true),
            toJSON: jest.fn().mockReturnValue(createdGroup)
        };

        it("should throw an error if the group is not found", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockResolvedValue(null);

            await expect(groupService.update(body, options, serviceData as IServiceData)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Group with ID ${body.id} not found.`)
            );
        });

        it("should throw a ServerError if updating the group fails", async (): Promise<void> => {
            const groupToUpdate = {
                update: jest.fn().mockRejectedValue(new Error(errorMessage))
            };

            Group.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            await expect(groupService.update(body, options, serviceData as IServiceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update group: ${errorMessage}`)
            );
        });

        it("should successfully update a group without roles", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);

            const result: IGroup = await groupService.update(body, options, serviceData as IServiceData);

            expect(groupToUpdate.update).toHaveBeenCalledWith(
                {name: body.name, description: body.description, label: body.label},
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdGroup);
        });

        it("should successfully update a group with roles", async (): Promise<void> => {
            const mockIncomingRoles = [
                {
                    role_id: "role-1",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                },
                {
                    role_id: "role-2",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                }
            ];

            Group.findByPk = jest.fn().mockResolvedValue(groupToUpdate);

            jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);

            GroupRole.destroy = jest.fn().mockResolvedValue(true);
            GroupRole.bulkCreate = jest.fn().mockResolvedValue(true);

            const result = await groupService.update({
                ...body,
                roles: mockIncomingRoles
            }, options, serviceData as IServiceData);

            expect(groupToUpdate.update).toHaveBeenCalledWith(
                {name: body.name, description: body.description, label: body.label},
                {transaction: expect.anything()}
            );

            expect(GroupRole.destroy).toHaveBeenCalledWith({
                where: {group_id: body.id, role_id: expect.anything()},
                transaction: expect.anything()
            });

            expect(GroupRole.bulkCreate).toHaveBeenCalledWith(
                [
                    {group_id: body.id, role_id: "role-1"},
                    {group_id: body.id, role_id: "role-2"}
                ],
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdGroup);
        });

        it("should throw a ServerError if finding updated group fails", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockResolvedValue(groupToUpdate);
            jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);

            Group.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(groupService.update(body, options, serviceData as IServiceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update group with error:  ${errorMessage}`)
            );
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if group is not found", async (): Promise<void> => {
            const body = {id: "1"};
            Group.findByPk = jest.fn().mockResolvedValue(null);

            await expect(groupService.fetchById(body, options, serviceData as IServiceData)).rejects.toThrow("Group with ID 1 not found.");
        });

        it("should fetch a group by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);
            Group.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await groupService.fetchById(body, options, serviceData as IServiceData);

            expect(Group.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching group fails", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(groupService.fetchById(body, options, serviceData as IServiceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get group by id with error:  ${errorMessage}`)
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IGroup = createdGroup;
            const cacheKey = `${CacheKeys.GROUP}:${body.id}`;

            jest.spyOn(groupService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IGroup = await groupService.fetchById(body, options, serviceData,);

            expect(result).toEqual(cachedUser);
            expect(groupService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};

        it("should throw an error if group is not found", async (): Promise<void> => {
            Group.destroy = jest.fn().mockResolvedValue(null);

            await expect(groupService.delete(body, serviceData as IServiceData)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Group.destroy fails", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(groupService.delete(body, serviceData as IServiceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete group with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when group is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            const group = {destroy: jest.fn().mockResolvedValue(deleteCount)};
            Group.findByPk = jest.fn().mockResolvedValue(group);

            await groupService.delete(body, serviceData);

            expect(Group.findByPk).toHaveBeenCalledWith("1");
            expect(group.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if role is not found", async (): Promise<void> => {
            Group.findByPk = jest.fn().mockResolvedValue(null);

            await expect(groupService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Group with ID 1 not found.`)
            );
        });

        it("should throw an error if role.destroy fails", async (): Promise<void> => {
            const errorMessage = "Database error";

            const group = {destroy: jest.fn().mockRejectedValue(new Error(errorMessage))};
            Group.findByPk = jest.fn().mockResolvedValue(group);

            await expect(groupService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete user images with error:  ${errorMessage}`)
            );
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const mockPaginate = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };
        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all groups successfully", async (): Promise<void> => {
            const options = {};
            const mockUser = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            const validateOutputMock = jest.spyOn(groupService, "validateOutput").mockReturnValue(createdGroup);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await groupService.fetchAll(params, options, serviceData as IServiceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching groups fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(groupService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IGroup>);

            const result: IPaginatedResult<IGroup> = await groupService.fetchAll(params, options, serviceData as IServiceData);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Group,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching groups fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(groupService.fetchAll(params, options, serviceData as IServiceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all groups with error:  Database connection failed"));
        });
    });
});
