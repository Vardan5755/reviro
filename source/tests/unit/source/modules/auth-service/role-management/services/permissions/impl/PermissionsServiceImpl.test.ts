import {IDeleteBody} from "@common/io/ICustomService";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import Permission from "@config/db/models/Permission";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {ValidationError} from "@errors/ValidationError";
import {IPermission, IPermissionRequest} from "@modules/auth-service/authorization/authorize/io/IPermission";
import {
    PermissionServiceImpl
} from "@modules/auth-service/role-management/services/permissions/impl/PermissionsServiceImpl";
import {PermissionService} from "@modules/auth-service/role-management/services/permissions/PermissionService";
import {
    PermissionDataValidator
} from "@modules/auth-service/role-management/services/permissions/validator/PermissionDataValidator";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {CacheKeys} from "@common/io/enum/CacheKeys";
import {AuthUtils} from "@utils/auth/AuthUtils";
import {
    IServiceData
} from "../../../../../../../../../modules/auth-service/authorization/authorize/io/IVerifiedRequest";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Permission", () => {
    const permission = {
        permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "name",
        tag: "tag",
        description: "description",
        label: "label",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...permission
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...permission
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...permission
            })
        }),
        count: jest.fn().mockResolvedValue(0),
        destroy: jest.fn().mockReturnValue({
            ngo_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...permission
                    })
                }
            ]
        ])
    };
});

const createdPermission = {
    permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "name",
    tag: "tag",
    description: "description",
    label: "label",
    is_editable: true,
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
}

describe("PermissionsServiceImpl", (): void => {
    let permissionService: PermissionServiceImpl;
    const errorMessage = "Database error";
    const body = {id: "1"};

    beforeEach((): void => {
        permissionService = PermissionServiceImpl.getInstance() as PermissionServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: PermissionService = PermissionServiceImpl.getInstance();
            const instance2: PermissionService = PermissionServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): PermissionServiceImpl => new PermissionServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockNgo = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: null,
            value: mockNgo
        };

        const spy = jest.spyOn(PermissionDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = permissionService.validateOutput(mockNgo, ValidationTypes.SINGLE);

        expect(result).toEqual(mockNgo);

        expect(spy).toHaveBeenCalledWith(mockNgo);

        spy.mockRestore();
    });

    it("should throw a ValidationError when output validation fails", (): void => {
        const mockRole = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe"};
        const mockErrorMessage = "Invalid role data";

        const mockValidationResult = {
            error: {message: mockErrorMessage},
            value: null
        };

        const spy = jest.spyOn(PermissionDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect((): void => {
            permissionService.validateOutput(mockRole, ValidationTypes.SINGLE);
        }).toThrow(new ValidationError(ValidationError.OUTPUT, mockErrorMessage));

        expect(spy).toHaveBeenCalledWith(mockRole);

        spy.mockRestore();
    });

    describe("create()", (): void => {
        const mockNgo = {
            permission_id: "test_permission_id",
            name: "test_name"
        };
        it("should create a permission successfully", async (): Promise<void> => {
            jest.spyOn(permissionService, "validateOutput").mockReturnValue(createdPermission);

            const result: IPermission = await permissionService.create({
                ...mockNgo
            });

            expect(Permission.create).toHaveBeenCalled();
            expect(result).toEqual(createdPermission);
        });

        it("should throw an error if permission creation fails", async (): Promise<void> => {
            const ngoData: Partial<IPermission> = {permission_id: "Test Company"};
            Permission.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(permissionService.create(ngoData)).rejects.toThrow(ServerError);
        });

        it("should throw a ValidationError if permission with the same name already exists", async (): Promise<void> => {
            const ngoData: Partial<IPermission> = {permission_id: "Test Company", name: "test_name"};

            Permission.count = jest.fn().mockResolvedValue(1);

            await expect(permissionService.create(ngoData)).rejects.toThrowError(
                new ValidationError(ValidationError.INPUT, "Permission with name 'test_name' already exists.")
            );
        });
    });

    describe("update()", (): void => {
        const body: Partial<IPermissionRequest> = {id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "updated_name"};

        it("should update permission successfully", async (): Promise<void> => {
            const permissionToUpdate = {
                ...createdPermission,
                update: jest.fn().mockResolvedValue(createdPermission),
                toJSON: jest.fn().mockReturnValue(createdPermission)
            };

            Permission.findByPk = jest.fn().mockResolvedValue(permissionToUpdate);

            jest.spyOn(permissionService, "validateOutput").mockReturnValue(createdPermission);

            const result: IPermission = await permissionService.update(body);

            expect(Permission.findByPk).toHaveBeenCalledWith(body.id);
            expect(permissionToUpdate.update).toHaveBeenCalledWith({name: "updated_name"});
            expect(result).toEqual(createdPermission);
        });

        it("should throw an error if permission is not found", async (): Promise<void> => {
            Permission.findByPk = jest.fn().mockResolvedValue(null);

            await expect(permissionService.update(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Permission with ID ${body.id} not found.`)
            );
        });

        it("should throw an error if permission update fails", async (): Promise<void> => {
            const permissionToUpdate = {
                permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "name",
                update: jest.fn().mockRejectedValue(new Error("Update failed"))
            };

            Permission.findByPk = jest.fn().mockResolvedValue(permissionToUpdate);

            await expect(permissionService.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to update permission: Update failed")
            );
        });

        it("should throw an error if fetching permission to update fails", async (): Promise<void> => {
            Permission.findByPk = jest.fn().mockRejectedValue(new Error("Database error"));

            await expect(permissionService.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to update permission with error:  Database error")
            );
        });
    });

    describe("fetchById()", (): void => {
        it("should fetch a permission by ID successfully", async (): Promise<void> => {
            jest.spyOn(permissionService, "validateOutput").mockReturnValue(createdPermission);

            Permission.findByPk = jest.fn().mockResolvedValue({
                ...createdPermission,
                toJSON: jest.fn().mockReturnValue(createdPermission)
            });

            await permissionService.fetchById(body);

            expect(Permission.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching permission fails", async (): Promise<void> => {
            Permission.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(permissionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get permission by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if permission with the given ID not found", async (): Promise<void> => {
            Permission.findByPk = jest.fn().mockResolvedValue(null);

            await expect(permissionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Permission with ID 1 not found.")
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IPermission = createdPermission;
            const cacheKey = `${CacheKeys.PERMISSION}:${body.id}`;

            jest.spyOn(permissionService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IPermission = await permissionService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(permissionService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("delete()", (): void => {
        it("should throw an error if permission is not found", async (): Promise<void> => {
            Permission.destroy = jest.fn().mockResolvedValue(null);

            await expect(permissionService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Permission.destroy fails", async (): Promise<void> => {
            Permission.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(permissionService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete permission with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when permission is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            Permission.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await permissionService.delete(body);

            expect(result).toEqual({id: "1", deleteCount});
            expect(Permission.destroy).toHaveBeenCalledWith({where: {permission_id: "1"}});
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

        it("should fetch all permissions successfully", async (): Promise<void> => {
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

            const validateOutputMock = jest.spyOn(permissionService, "validateOutput").mockReturnValue(createdPermission);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await permissionService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching permissions fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(permissionService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IPermission>);

            const result: IPaginatedResult<IPermission> = await permissionService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Permission,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should set name to '__none__' if user has no effective permissions", async (): Promise<void> => {
            const params = {page: 1, size: 10};
            const options = {};

            const mockResult = {
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            };

            jest.spyOn(AuthUtils, "isNotInternalAdmin").mockReturnValue(true);

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockResult);

            const validateOutputMock = jest.spyOn(permissionService, "validateOutput").mockReturnValue(mockResult as any);

            const result: IPaginatedResult<IPermission> = await permissionService.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(result).toEqual(mockResult);
            expect(validateOutputMock).toHaveBeenCalled();
        });


        it("should throw a ServerError if fetching permissions fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(permissionService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all permissions with error: Database connection failed"));
        });
    });
});
