import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import Role from '@config/db/models/Role';
import RolePermission from '@config/db/models/RolePermission';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IRole, IRoleRequest} from '@modules/auth-service/authorization/authorize/io/IRole';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {RoleServiceImpl} from '@modules/auth-service/role-management/services/roles/impl/RoleServiceImpl';
import {RoleService} from '@modules/auth-service/role-management/services/roles/RoleService';
import {RoleDataValidator} from '@modules/auth-service/role-management/services/roles/validator/RoleDataValidator';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {CacheKeys} from "@common/io/enum/CacheKeys";
import {RedisCacheUtils} from "../../../../../../../../../utils/cache/RedisCacheUtils";

jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("@modules/auth-service/role-management/services/roles/validator/RoleDataValidator");

jest.mock("@config/db/models/Role", () => {
    const role = {
        role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "John",
        description: "Doe",
        permissions: [
            {
                permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "as",
                created_at: 0,
                updated_at: 0
            }
        ],
        created_at: 0,
        updated_at: 0
    };

    return {
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...role
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...role
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...role
            })
        }),
        count: jest.fn().mockResolvedValue(0),
        destroy: jest.fn().mockReturnValue({
            role_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...role
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/RolePermission", () => {
    const role = {
        permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...role,
            dataValues: {
                ...role
            },
            toJSON: jest.fn().mockReturnValue({
                ...role
            })
        })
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

const createdRole = {
    role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "John",
    description: "Doe",
    is_editable: true,
    permissions: [
        {
            permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "as",
            is_editable: true,
            created_at: 0,
            updated_at: 0
        }
    ],
    created_at: 0,
    updated_at: 0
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

describe("RoleServiceImpl", (): void => {
    let roleService: RoleServiceImpl;
    const errorMessage = "Database error";
    const body = {
        id: "1",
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
        ]
    };
    const options = {};
    const redisInstance: RedisCacheUtils = RedisCacheUtils.getInstance();
    beforeEach((): void => {
        roleService = RoleServiceImpl.getInstance() as RoleServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: RoleService = RoleServiceImpl.getInstance();
            const instance2: RoleService = RoleServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): RoleServiceImpl => new RoleServiceImpl((): void => {
            }, undefined, redisInstance)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockRole = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe"};

        const mockValidationResult = {
            error: null,
            value: mockRole
        };

        const spy = jest.spyOn(RoleDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = roleService.validateOutput(mockRole, ValidationTypes.SINGLE);

        expect(result).toEqual(mockRole);

        expect(spy).toHaveBeenCalledWith(mockRole);

        spy.mockRestore();
    });

    it("should throw a ValidationError when output validation fails", (): void => {
        const mockRole = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe"};
        const mockErrorMessage = "Invalid role data";

        const mockValidationResult = {
            error: {message: mockErrorMessage},
            value: null
        };

        const spy = jest.spyOn(RoleDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect((): void => {
            roleService.validateOutput(mockRole, ValidationTypes.SINGLE);
        }).toThrow(new ValidationError(ValidationError.OUTPUT, mockErrorMessage));

        expect(spy).toHaveBeenCalledWith(mockRole);

        spy.mockRestore();
    });

    describe("create()", (): void => {
        const roleData: Partial<IRoleRequest> = {
            name: "Existing Role",
            description: "Test description",
            label: "Test label",
            is_editable: true,
            permissions: []
        };

        it("should create a role successfully", async (): Promise<void> => {
            jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);

            const result: IRole = await roleService.create({
                ...createdRole
            });

            expect(Role.create).toHaveBeenCalled();

            expect(result).toEqual(createdRole);
        });

        it("should throw an error if role creation fails", async (): Promise<void> => {
            const roleData: Partial<IRole> = {role_id: "Test Company"};
            Role.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(roleService.create(roleData)).rejects.toThrow(ServerError);
        });

        it("should throw a ValidationError if role already exists", async (): Promise<void> => {
            jest.spyOn(Role, "count").mockResolvedValue(1);

            await expect(roleService.create(roleData)).rejects.toThrow(ValidationError);
            await expect(roleService.create(roleData)).rejects.toThrow("Role with name 'Existing Role' already exists.");
        });

        it("should throw a ServerError if retrieving the created role fails", async (): Promise<void> => {
            jest.spyOn(Role, "count").mockResolvedValue(0);

            const mockGroup = {role_id: 1, name: "New Role", description: "Test description", label: "Test label"};
            jest.spyOn(Role, "create").mockResolvedValue(mockGroup as unknown as Role);

            jest.spyOn(Role, "findByPk").mockRejectedValue(new Error("Failed to retrieve role"));

            await expect(roleService.create(roleData)).rejects.toThrow(ServerError);
            await expect(roleService.create(roleData)).rejects.toThrow("Create role: Failed to get role: Failed to retrieve role");
        });

        it("should throw a ServerError if failed to retrieve the updated role after update", async (): Promise<void> => {
            const errorMessage = "Error fetching updated role";

            const roleToUpdate = {
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue(createdRole)
            };

            Role.findByPk = jest.fn().mockResolvedValue(roleToUpdate);

            Role.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);

            await expect(roleService.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update role with error:  ${errorMessage}`)
            );
        });
    });

    describe("update()", (): void => {
        const roleToUpdate = {
            update: jest.fn().mockResolvedValue(true),
            toJSON: jest.fn().mockReturnValue(createdRole)
        };

        it("should throw an error if the role is not found", async (): Promise<void> => {
            Role.findByPk = jest.fn().mockResolvedValue(null);

            await expect(roleService.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Role with ID ${body.id} not found.`)
            );
        });

        it("should throw a ServerError if updating the role fails", async (): Promise<void> => {
            const roleToUpdate = {
                update: jest.fn().mockRejectedValue(new Error(errorMessage))
            };

            Role.findByPk = jest.fn().mockResolvedValue(roleToUpdate);

            await expect(roleService.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update role: ${errorMessage}`)
            );
        });

        it("should successfully update a role without roles", async (): Promise<void> => {
            Role.findByPk = jest.fn().mockResolvedValue(roleToUpdate);

            jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);

            const result = await roleService.update(body, options, serviceData);

            expect(roleToUpdate.update).toHaveBeenCalledWith(
                {name: body.name, description: body.description, label: body.label},
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdRole);
        });

        it("should successfully update a role with roles", async (): Promise<void> => {
            const mockIncomingPermissions = [
                {
                    permission_id: "permission-1",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                },
                {
                    permission_id: "permission-2",
                    name: "",
                    is_editable: true,
                    created_at: 0,
                    updated_at: 0
                }
            ];

            Role.findByPk = jest.fn().mockResolvedValue(roleToUpdate);

            jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);

            RolePermission.destroy = jest.fn().mockResolvedValue(true);
            RolePermission.bulkCreate = jest.fn().mockResolvedValue(true);

            const result: IRole = await roleService.update({
                ...body,
                permissions: mockIncomingPermissions
            }, options, serviceData);

            expect(roleToUpdate.update).toHaveBeenCalledWith(
                {name: body.name, description: body.description, label: "label"},
                {transaction: expect.anything()}
            );

            expect(RolePermission.destroy).toHaveBeenCalledWith({
                where: {role_id: body.id, permission_id: expect.anything()},
                transaction: expect.anything()
            });

            expect(RolePermission.bulkCreate).toHaveBeenCalledWith(
                [
                    {role_id: body.id, permission_id: "permission-1"},
                    {role_id: body.id, permission_id: "permission-2"}
                ],
                {transaction: expect.anything()}
            );

            expect(result).toEqual(createdRole);
        });

        it("should throw a ServerError if retrieving the updated role fails", async (): Promise<void> => {
            const errorMessage = "Error retrieving updated role";

            Role.findByPk = jest.fn()
                .mockResolvedValueOnce({
                    update: jest.fn().mockResolvedValue(true),
                    toJSON: jest.fn().mockReturnValue(createdRole)
                })
                .mockRejectedValueOnce(new Error(errorMessage));

            await expect(roleService.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Update role: Failed to get role: ${errorMessage}`)
            );
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if role is not found", async (): Promise<void> => {
            const body = {id: "1"};
            Role.findByPk = jest.fn().mockResolvedValue(null);

            await expect(roleService.fetchById(body, options, serviceData)).rejects.toThrow("Role with ID 1 not found.");
        });

        it("should fetch a role by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);
            Role.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await roleService.fetchById(body, options, serviceData);

            expect(Role.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching role fails", async (): Promise<void> => {
            Role.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(roleService.fetchById(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get role by id with error:  ${errorMessage}`)
            );
        });
    });

    describe("delete()", (): void => {

        const body = {id: "1"};


        it("should throw an error if role is not found", async (): Promise<void> => {
            Role.destroy = jest.fn().mockResolvedValue(null);

            await expect(roleService.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Role.destroy fails", async (): Promise<void> => {
            Role.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(roleService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete role with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when role is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            const role = {destroy: jest.fn().mockResolvedValue(deleteCount)};
            Role.findByPk = jest.fn().mockResolvedValue(role);

            await roleService.delete(body, serviceData);

            expect(Role.findByPk).toHaveBeenCalledWith("1");
            expect(role.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if role is not found", async (): Promise<void> => {
            Role.findByPk = jest.fn().mockResolvedValue(null);


            await expect(roleService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Role with ID 1 not found.`)
            );
        });

        it("should throw an error if role.destroy fails", async (): Promise<void> => {
            const errorMessage = "Database error";

            const role = {destroy: jest.fn().mockRejectedValue(new Error(errorMessage))};
            Role.findByPk = jest.fn().mockResolvedValue(role);

            await expect(roleService.delete(body, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete user images with error:  ${errorMessage}`)
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IRole = createdRole;
            const cacheKey = `${CacheKeys.ROLE}:${body.id}`;

            jest.spyOn(roleService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IRole = await roleService.fetchById(body, options, serviceData);

            expect(result).toEqual(cachedUser);
            expect(roleService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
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

        it("should fetch all roles successfully", async (): Promise<void> => {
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

            const validateOutputMock = jest.spyOn(roleService, "validateOutput").mockReturnValue(createdRole);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await roleService.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching roles fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(roleService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IRole>);

            const result: IPaginatedResult<IRole> = await roleService.fetchAll(params, options, serviceData);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Role,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching roles fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(roleService.fetchAll(params, options, serviceData))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all roles with error:  Database connection failed"));
        });
    });
});
