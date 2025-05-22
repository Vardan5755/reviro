import {Constants} from '@common/io/Constants';
import {AssociationTypes} from '@common/io/enum/AssociationTypes';
import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import {IDeleteBody} from '@common/io/ICustomService';
import Group from '@config/db/models/Group';
import Permission from '@config/db/models/Permission';
import Role from '@config/db/models/Role';
import User from '@config/db/models/User';
import UserGroup from '@config/db/models/UserGroup';
import UserRole from '@config/db/models/UserRole';
import {RabbitManager} from '@config/rabbit/RabbitManager';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {IGroup} from '@modules/auth-service/authorization/authorize/io/IGroup';
import {IRole} from '@modules/auth-service/authorization/authorize/io/IRole';
import {IServiceData} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {AuthenticationService} from '@modules/auth-service/authorization/verify/jwt/AuthenticationService';
import {IUser} from '@modules/user-service/services/io/IUser';
import {UserServiceImpl} from '@modules/user-service/services/user/impl/UserServiceImpl';
import {UserService} from '@modules/user-service/services/user/UserService';
import {UserDataValidator} from '@modules/user-service/services/user/validator/UserDataValidator';
import {FileUtils} from '@utils/image/FileUtils';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {PasswordUtils} from '@utils/password/PasswordUtils';
import {FindOptions} from 'sequelize';
import {PostgresManager} from "@config/db/PostgresManager";
import {GroupServiceImpl} from "@modules/auth-service/role-management/services/groups/impl/GroupServiceImpl";
import {CacheKeys} from "../../../../../../../../common/io/enum/CacheKeys";

jest.mock("@modules/user-service/services/user/validator/UserDataValidator", () => {
    const joi = require("joi");
    return {
        UserDataValidator: {
            outputSchema: joi.object({
                id: joi.string().required()
            }),
            validateOnboardCustomerRequestBody: jest.fn((): boolean => true),
            validateCreateRequestBody: jest.fn((): boolean => true),
            validateFetchByIdRequestBody: jest.fn((): boolean => true),
            validateUpdateRequestBody: jest.fn((): boolean => true),
            validateUpdateRequestParams: jest.fn((): boolean => true),
            validateDeleteRequestBody: jest.fn((): boolean => true),
            validateBuildSelfOnboardingURLRequestBody: jest.fn((): boolean => true),
            outputValidate: jest.fn((): boolean => true),
            validateFetchUserByGoogleIdRequestBody: jest.fn((): boolean => true),
            validateFetchUserByEmailRequestBody: jest.fn((): boolean => true),
            validateOnboardingURLOutput: jest.fn((): boolean => true),
        }
    };
});
jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("bcryptjs", () => ({
    hash: jest.fn()
}));
jest.mock("@config/db/models/User", () => {
    const user = {
        user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        last_name: "Doe",
        password: "12334",
        is_active: true,
        email: "john.doe@example.com",
        google_id: "123",
        roles: [
            {
                "role_id": "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                "name": "read:user"
            }
        ],
        groups: [
            {
                "group_id": "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                "name": "read:user"
            }
        ],
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {

        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...user
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...user
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...user
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...user
                    })
                }
            ],
            count: 1
        })
    };
});

jest.mock("@modules/auth-service/authorization/verify/jwt/AuthenticationService", () => ({
    AuthenticationService: {
        generateJWT: jest.fn()
    }
}));

jest.mock("@config/db/models/UserRole", () => {
    const userRole = {
        user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        role_id: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...userRole,
            dataValues: {
                ...userRole
            },
            toJSON: jest.fn().mockReturnValue({
                ...userRole
            })
        }),
        destroy: jest.fn()
    };
});

jest.mock("@config/db/models/UserGroup", () => {
    const userGroup = {
        user_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        group_id: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        bulkCreate: jest.fn().mockResolvedValue({
            ...userGroup,
            dataValues: {
                ...userGroup
            },
            toJSON: jest.fn().mockReturnValue({
                ...userGroup
            })
        }),
        destroy: jest.fn()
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

const user = {
    first_name: "John",
    last_name: "Doe",
    parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    email: "john.doe@example.com",
    google_id: "123"
};

const createdUser: IUser = {
    user_id: "123",
    first_name: "John",
    is_editable: true,
    last_name: "Doe",
    parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    title: "John Doe",
    is_active: true,
    gender: "male",
    email: "john.doe@example.com",
    google_id: "123",
    roles: [
        {
            role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
            name: "read:user",
            is_editable: true,
            created_at: 0,
            updated_at: 0
        }
    ],
    groups: [
        {
            group_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
            is_editable: true,
            name: "read:user",
            created_at: 0,
            updated_at: 0
        }
    ],
    created_at: Date.now(),
    updated_at: Date.now()
};

const paginatedGroupResult: IPaginatedResult<IGroup> = {
    data: [
        {
            group_id: "group_654321",
            name: "Viewer Group",
            is_editable: false,
            label: "viewer",
            roles: [
                {
                    role_id: "role_2",
                    name: "Viewer",
                    description: "Read-only access role",
                    is_editable: false,
                    created_at: 0,
                    updated_at: 0
                }
            ],
            permissions: [
                {
                    permission_id: "perm_3",
                    name: "view_data",
                    description: "Can view data only",
                    is_editable: false
                }
            ],
            created_at: 1715647200000,
            updated_at: 1715650800000
        }
    ],
    pages: {
        current: 1,
        hasNext: true,
        hasPrev: false,
        next: 2,
        prev: 0,
        total_pages: 5,
        total_items: 10
    }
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

describe("UserServiceImpl", (): void => {
    let service: UserServiceImpl;
    let result: IUser;
    const body = {id: "123"};
    const options = {};

    beforeEach((): void => {
        service = UserServiceImpl.getInstance() as UserServiceImpl;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: UserService = UserServiceImpl.getInstance();
            const instance2: UserService = UserServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void => {
            expect((): UserServiceImpl => new UserServiceImpl(Enforce, undefined, undefined, undefined)).toThrow(InstantiationError);
        });
    });

    it("should throw a ValidationError if output validation fails", (): void => {
        const mockUser = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: {message: "Invalid data"},
            value: null
        } as any;

        const spy = jest.spyOn(UserDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => service.validateOutput(mockUser, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data")
        );

        expect(spy).toHaveBeenCalledWith(mockUser);

        spy.mockRestore();
    });

    describe("create", (): void => {
        it("should throw ServerError if user creation fails", async (): Promise<void> => {
            const body = {
                email: "test@example.com"
            };
            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.create as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.create(body, {}, serviceData)).rejects.toThrow(ServerError);
        });

        it("should create user and assign groups when groups are provided", async (): Promise<void> => {
            const body = {
                email: "test@example.com",
                password: "securepassword",
                groups: [
                    {group_id: "group-1"},
                    {group_id: "group-2"}
                ]
            };

            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: body});

            const createdUser = {user_id: "user-123", toJSON: jest.fn().mockReturnValue(body)};
            (User.create as jest.Mock).mockResolvedValue(createdUser);
            (UserGroup.bulkCreate as jest.Mock).mockResolvedValue(undefined);
            jest.spyOn(GroupServiceImpl.getInstance(), "fetchAll").mockResolvedValue(paginatedGroupResult);
            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser as unknown as IUser);
            const result: IUser = await service.create(body as any, {}, serviceData);

            expect(User.create).toHaveBeenCalledWith(
                expect.objectContaining(body),
                expect.any(Object)
            );

            expect(UserGroup.bulkCreate).toHaveBeenCalledWith(
                [
                    {group_id: "group-1", user_id: "user-123"},
                    {group_id: "group-2", user_id: "user-123"}
                ],
                expect.any(Object)
            );
            expect(result).toEqual(createdUser);
        });

        it("should return the created user on success", async (): Promise<void> => {
            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: user});

            const userToCreate = {...createdUser, partner_id: null};

            (User.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(userToCreate)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(userToCreate);
            jest.spyOn(GroupServiceImpl.getInstance(), "fetchAll").mockResolvedValue(paginatedGroupResult);
            result = await service.create(userToCreate, {}, serviceData);

            expect(result).toEqual(userToCreate);
            expect(User.create).toHaveBeenCalled();
        });

        it("should throw ServerError if fetching the created user fails", async (): Promise<void> => {
            const body = {
                email: "test@example.com",
                password: "securepassword"
            };

            const hashedPassword = "hashed-securepassword";

            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: body});

            const createdUser = {user_id: "user-123"};

            jest.spyOn(PasswordUtils, "generatePassword").mockResolvedValue({hashedPassword} as any);

            (User.create as jest.Mock).mockResolvedValue(createdUser);

            (User.findByPk as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(service.create(body, {}, serviceData)).rejects.toThrow(ServerError);
            await expect(service.create(body, {}, serviceData)).rejects.toThrow("Create user: Failed to get user: Database error");

            expect(User.create).toHaveBeenCalled();
            expect(User.findByPk).toHaveBeenCalledWith("user-123", {
                    include: [
                        {
                            model: Group,
                            include: [
                                {
                                    model: Role,
                                    include: [Permission]
                                }
                            ]
                        },
                        {
                            model: Role,
                            include: [Permission]
                        }
                    ]
                }
            );
        });
    });

    describe("delete", (): void => {
        const mockUser = {
            id: "123",
            image: "image.jpg",
            destroy: jest.fn().mockResolvedValue(1)
        };

        it("should throw ServerError if no user is deleted", async (): Promise<void> => {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if deletion fails", async (): Promise<void> => {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.destroy as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.delete(body, serviceData)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if finding the user throws an error", async (): Promise<void> => {
            const errorMessage = "DB connection failed";

            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.delete(body, serviceData)).rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to delete user with error:  ${errorMessage}`));
        });

        it("should throw ServerError if user is not found", async (): Promise<void> => {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.delete(body, serviceData)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, "User with ID 123 not found."));
        });

        it("should return delete count and ID on successful deletion", async (): Promise<void> => {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue();

            const result: IDeleteBody = await service.delete(body, serviceData);

            expect(result).toEqual({id: "123"});
            expect(mockUser.destroy).toHaveBeenCalledWith();
            expect(FileUtils.deleteImage).toHaveBeenCalledWith(mockUser.image);
        });

        it("should throw ServerError if user.destroy() fails", async (): Promise<void> => {
            const mockUser = {
                id: "123",
                image: "image.jpg",
                destroy: jest.fn().mockRejectedValue(new Error("Delete operation failed"))
            };

            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(FileUtils, "deleteImage").mockResolvedValue();

            await expect(service.delete(body, serviceData)).rejects.toThrow(new ServerError(ServerError.INTERNAL, "Failed to delete user images with error:  Delete operation failed"));
        });
    });

    describe("updateAssociatedEntities", (): void => {
        const associationData: (IRole | IGroup)[] = [
            {role_id: "role-1", name: "test1", is_editable: true, created_at: 0, updated_at: 0},
            {role_id: "role-2", name: "test2", is_editable: true, created_at: 0, updated_at: 0}
        ];
        const userToUpdate = {
            toJSON: jest.fn().mockReturnValue({
                user_id: "user-123",
                first_name: "John",
                last_name: "Doe",
                is_active: true,
                email: "john.doe@example.com",
                google_id: "123",
                roles: [
                    {role_id: "role-1", name: "test1", created_at: 0, updated_at: 0},
                    {role_id: "role-3", name: "test3", created_at: 0, updated_at: 0}
                ],
                groups: [],
                created_at: Date.now(),
                updated_at: Date.now(),
                title: "John Doe",
                gender: "male"
            })
        };

        const options: FindOptions = {transaction: {} as any};

        it("should remove old roles and add new roles", async (): Promise<void> => {
            const spyRemove = jest.spyOn(UserRole, "destroy").mockResolvedValue(undefined);
            const spyAdd = jest.spyOn(UserRole, "bulkCreate").mockResolvedValue(undefined);

            await service["updateAssociatedEntities"](userToUpdate as any, AssociationTypes.ROLES, body.id, associationData as unknown as IRole[], options);

            expect(spyRemove).toHaveBeenCalledWith({
                where: {
                    user_id: body.id,
                    role_id: ["role-3"]
                },
                transaction: options.transaction
            });

            expect(spyAdd).toHaveBeenCalled();
        });

        it("should throw ServerError if there is an issue with updating associations", async (): Promise<void> => {
            const spyRemove = jest.spyOn(UserRole, "destroy").mockRejectedValue(new Error("DB error"));

            await expect(
                service["updateAssociatedEntities"](userToUpdate as any, AssociationTypes.ROLES, body.id, associationData as unknown as IRole[], options)
            ).rejects.toThrow(ServerError);

            expect(spyRemove).toHaveBeenCalled();
        });
    });

    describe("update", (): void => {
        const body = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            password: "newpassword123",
            image: "new-image.jpg"
        };

        const mockUser = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            image: "old-image.jpg",
            update: jest.fn().mockResolvedValue([1]),
            toJSON: jest.fn().mockReturnValue({
                id: body.id,
                name: body.name,
                image: "new-image.jpg"
            })
        };

        it("should throw ServerError if user is not found", async (): Promise<void> => {
            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            (User.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.update(body, options, serviceData)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, `User with ID ${body.id} not found.`));
        });

        it("should successfully update the user and return updated data", async (): Promise<void> => {
            const commit = jest.fn();
            const rollback = jest.fn();
            const mockTransaction = {commit, rollback};

            const mockSequelize = {
                transaction: jest.fn().mockResolvedValue(mockTransaction)
            };

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({sequelize: mockSequelize} as any);

            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);
            (User.findByPk as jest.Mock).mockResolvedValueOnce(mockUser).mockResolvedValueOnce(mockUser);

            const result = await service.update(body, {}, serviceData);

            expect(mockSequelize.transaction).toHaveBeenCalled();
            expect(commit).toHaveBeenCalled();
            expect(result).toEqual(createdUser);
        });


        it("should throw ServerError if update fails after finding user", async (): Promise<void> => {
            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            const mockUser = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                image: "old-image.jpg",
                update: jest.fn().mockRejectedValue(new Error("DB error")),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            };

            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await expect(service.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Update Associations: Failed to update user with error: DB error")
            );
        });

        it("should throw ServerError if finding the user throws an error", async (): Promise<void> => {
            const errorMessage = "DB connection failed";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update user with error: ${errorMessage}`)
            );
        });

        it("should throw ServerError if password generation fails", async (): Promise<void> => {
            const errorMessage = "Password hashing failed";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${errorMessage}`)
            );

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);
        });

        it("should update password correctly when password is provided", async (): Promise<void> => {
            const hashedPassword = "hashedpassword123";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(service, "validateOutput").mockReturnValue({
                ...createdUser,
                password: hashedPassword
            });

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockResolvedValue({
                password: body.password,
                hashedPassword: hashedPassword
            });

            const updatedUser: IUser = await service.update(body, options, serviceData);

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);

            expect(updatedUser.password).toBe(hashedPassword);

            expect(mockUser.update).toHaveBeenCalled();
        });

        it("should throw ServerError if retrieving the updated user fails", async (): Promise<void> => {
            const errorMessage = "Failed to retrieve updated user";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            (User.findByPk as jest.Mock)
                .mockResolvedValueOnce(mockUser)
                .mockRejectedValueOnce(new Error(errorMessage));

            await expect(service.update(body, options, serviceData)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Update role: Failed to get role: ${errorMessage}`)
            );
        });

        it("should update roles if roles are provided", async (): Promise<void> => {
            const updatedRoles: string[] = [
                "user"
            ];

            const updatedBody = {
                ...body,
                roles: updatedRoles
            };

            jest.spyOn(service as any, "updateAssociatedEntities").mockResolvedValue(undefined);
            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await service.update(updatedBody as unknown as IRole, options, serviceData);

            expect(service["updateAssociatedEntities"]).toHaveBeenCalledWith(mockUser, "roles", updatedBody.id, updatedBody.roles, expect.any(Object));
        });

        it("should update groups if groups are provided", async (): Promise<void> => {
            const updatedGroups = [
                "group1",
                "group2"
            ];

            const updatedBody = {
                ...body,
                groups: updatedGroups
            };

            jest.spyOn(service as any, "updateAssociatedEntities").mockResolvedValue(undefined);
            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await service.update(updatedBody as unknown as IGroup, options, serviceData);

            expect(service["updateAssociatedEntities"]).toHaveBeenCalledWith(mockUser, "groups", updatedBody.id, updatedBody.groups, expect.any(Object));
        });

        it("should successfully update the user and return updated data", async (): Promise<void> => {
            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await service.update(body, options, serviceData);

            expect(mockUser.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: body.name,
                    image: "new-image.jpg"
                }),
                expect.any(Object)
            );

            expect(mockUser.toJSON).toHaveBeenCalled();
            expect(FileUtils.deleteImage).toHaveBeenCalled();
        });
    });

    describe("fetchByID", (): void => {
        it("should return the user on successful fetch", async (): Promise<void> => {
            (UserDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            result = await service.fetchById(body);

            expect(result).toEqual(createdUser);
            expect(User.findByPk).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should enforce partner access if userProfile exists in service_data", async (): Promise<void> => {

            (UserDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const mockToJSON = jest.fn().mockReturnValue(createdUser);
            (User.findByPk as jest.Mock).mockResolvedValue({toJSON: mockToJSON});

            const enforceSpy = jest.spyOn(service["partnerAccessControlService"], "enforcePartnerAccess").mockImplementation();

            const validateOutputSpy = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            const result: IUser = await service.fetchById(body, {}, serviceData);

            expect(result).toEqual(createdUser);
            expect(User.findByPk).toHaveBeenCalled();
            expect(enforceSpy).toHaveBeenCalled();
            expect(validateOutputSpy).toHaveBeenCalled();
        });


        it("should throw an error if fetching the user fails", async (): Promise<void> => {
            (UserDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const errorMessage = "Database connection error";
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${errorMessage}`)
            );

            expect(User.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if the user is not found", async (): Promise<void> => {
            const errorMessage = `User with ID ${body.id} not found.`;

            (UserDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, errorMessage)
            );

            expect(User.findByPk).toHaveBeenCalled();
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IUser = createdUser;
            const cacheKey = `${CacheKeys.USER}:${body.id}:options=${service["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IUser = await service.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("resendOnboardingEmail", (): void => {
        it("should successfully resend the onboarding email", async (): Promise<void> => {
            jest.spyOn(service, "fetchById").mockResolvedValue(createdUser);

            (AuthenticationService.generateJWT as jest.Mock).mockReturnValue("mock_access_token");

            jest.spyOn(RabbitManager.getInstance(), "publish").mockResolvedValue(undefined);

            result = await service.resendOnboardingEmail({id: "123"});

            expect(service.fetchById).toHaveBeenCalledWith({id: "123"}, {});

            expect(AuthenticationService.generateJWT).toHaveBeenCalledWith(
                {login_type: "USER_LOGIN"},
                {subject: "123", expiresIn: Constants.DEFAULT_JWT_EXPIRATION}
            );
            expect(result).toEqual(createdUser);
        });

        it("should throw ServerError when fetchById fails", async (): Promise<void> => {
            jest.spyOn(service, "fetchById").mockRejectedValue(new Error("Database error"));

            await expect(service.resendOnboardingEmail({id: "123"})).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Database error")
            );

            expect(service.fetchById).toHaveBeenCalledWith({id: "123"}, {});
        });
    });

    describe("fetchAll", (): void => {
        const params = {page: 1, size: 10};
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should return paginated user data on successful fetch", async (): Promise<void> => {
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

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await service.fetchAll(params, options, serviceData);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should return empty result if no user match the filters", async (): Promise<void> => {
            const options = {where: {first_name: "Nonexistent"}};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {first_name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<IUser>);

            const result: IPaginatedResult<IUser> = await service.fetchAll(params, options, serviceData);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                User,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching users fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(service.fetchAll(params, options, serviceData)).rejects.toThrow(ServerError);

            await expect(service.fetchAll(params, options, serviceData)).rejects.toThrow(
                "Failed to get all users with error:  Database error"
            );

            expect(PaginationUtils.paginate).toHaveBeenCalled();
        });
    });

    describe("fetchByEmail", (): void => {
        const body = {email: "john.doe@example.com"};

        it("should throw ServerError if fetching by email fails", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the user on successful fetch", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            (User.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });
            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            await service.fetchByEmail(body);

            expect(User.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({
                error: {message: "Invalid email format"}
            });

            await expect(service.fetchByEmail(body)).rejects.toThrow(
                new ValidationError(ValidationError.INPUT, "Invalid email format")
            );

            expect(UserDataValidator.validateFetchUserByEmailRequestBody).toHaveBeenCalledWith(body);
        });

        it("should return null if no user is found and shouldThrow is false", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByEmail(body, false);

            expect(result).toBeNull();

            expect(User.findOne).toHaveBeenCalledWith({where: {email: body.email}});
        });

        it("should throw ServerError if no user is found", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IUser = createdUser;
            const cacheKey = `${CacheKeys.USER}:${body.email}:options=${service["cacheUtils"].serializeCacheKeyOptions({})}`;

            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IUser = await service.fetchByEmail(body, false);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchByGoogleId", (): void => {
        const body = {google_id: "google-id-123"};

        it("should throw ServerError if fetching by Google ID fails", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });

        it("should return the reviewer on successful fetch", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            (User.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            await service.fetchByGoogleId(body);

            expect(User.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                error: {
                    message: "Invalid Google ID format"
                }
            });

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);

            expect(UserDataValidator.validateFetchUserByGoogleIdRequestBody).toHaveBeenCalledWith(body);
        });

        it("should return null if no user is found and shouldThrow is false", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByGoogleId(body, false);

            expect(result).toBeNull();

            expect(UserDataValidator.validateFetchUserByGoogleIdRequestBody).toHaveBeenCalledWith(body);
            expect(User.findOne).toHaveBeenCalledWith({where: {google_id: body.google_id}});
        });

        it("should throw ServerError if no user is found", async (): Promise<void> => {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
            (User.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IUser = createdUser;
            const cacheKey = `${CacheKeys.USER}:${body.google_id}`;
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IUser = await service.fetchByGoogleId(body, false);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });
});

function Enforce(): void {
}
