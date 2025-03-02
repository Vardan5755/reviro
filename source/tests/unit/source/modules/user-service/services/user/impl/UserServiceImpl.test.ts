import { IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IUser } from "@modules/user-service/services/io/IUser";
import {
    UserServiceImpl
} from "@modules/user-service/services/user/impl/UserServiceImpl";
import { UserService } from "@modules/user-service/services/user/UserService";
import {
    UserDataValidator
} from "@modules/user-service/services/user/validator/UserDataValidator";
import { ImageUtils } from "@utils/image/ImageUtils";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { PasswordUtils } from "@utils/password/PasswordUtils";

jest.mock("@modules/user-service/services/user/validator/UserDataValidator");
jest.mock("@utils/pagination/app/PaginationUtils");
jest.mock("bcryptjs", () => ({
    hash: jest.fn()
}));
jest.mock("@utils/image/ImageUtils", () => ({
    ImageUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));
jest.mock("@config/db/models/User", () =>
{
    const user = {
        user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        last_name: "Doe",
        password: "12334",
        email: "john.doe@example.com",
        google_id: "123",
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

const user = {
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123"
};

const createdUser: IUser = {
    user_id: "123",
    first_name: "John",
    last_name: "Doe",
    title: "John Doe",
    gender:"male",
    email: "john.doe@example.com",
    google_id: "123",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("UserServiceImpl", (): void =>
{
    let service: UserServiceImpl;
    let result: IUser;
    const body = { id: "123" };

    beforeEach((): void =>
    {
        service = UserServiceImpl.getInstance() as UserServiceImpl;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: UserService = UserServiceImpl.getInstance();
            const instance2: UserService = UserServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void =>
        {
            expect((): UserServiceImpl => new UserServiceImpl(Enforce)).toThrow(InstantiationError);
        });
    });

    it("should throw a ValidationError if output validation fails", (): void =>
    {
        const mockUser = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com" };

        const mockValidationResult = {
            error: { message: "Invalid data" },
            value: null
        } as any;

        const spy = jest.spyOn(UserDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => service.validateOutput(mockUser, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data")
        );

        expect(spy).toHaveBeenCalledWith(mockUser);

        spy.mockRestore();
    });

    describe("create", (): void =>
    {
        it("should throw ServerError if user creation fails", async (): Promise<void> =>
        {
            const body = { email: "test@example.com" };
            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.create as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.create(body)).rejects.toThrow(ServerError);
        });

        it("should return the created user on success", async (): Promise<void> =>
        {
            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: user });

            (User.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            result = await service.create(createdUser);

            expect(result).toEqual(createdUser);
            expect(User.create).toHaveBeenCalled();
        });
    });

    describe("delete", (): void =>
    {
        it("should throw ServerError if no user is deleted", async (): Promise<void> =>
        {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if deletion fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.destroy as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if finding the user throws an error", async (): Promise<void> =>
        {
            const errorMessage = "DB connection failed";

            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.delete(body)).rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to delete user with error:  ${errorMessage}`));
        });

        it("should throw ServerError if user is not found", async (): Promise<void> =>
        {
            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.delete(body)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, "Customer with ID 123 not found."));
        });

        it("should return delete count and ID on successful deletion", async (): Promise<void> =>
        {
            const mockUser = {
                id: "123",
                image: "image.jpg",
                destroy: jest.fn().mockResolvedValue(1)
            };

            (UserDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const result: IDeleteBody = await service.delete(body);

            expect(result).toEqual({ id: "123" });
            expect(mockUser.destroy).toHaveBeenCalledWith({ force: true });
        });
    });

    describe("update", (): void =>
    {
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

        it("should throw ServerError if user is not found", async (): Promise<void> =>
        {
            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            (User.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.update(body)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, `User with ID ${body.id} not found.`));
        });

        it("should throw ServerError if update fails after finding user", async (): Promise<void> =>
        {
            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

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

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "DB error")
            );
        });

        it("should throw ServerError if finding the user throws an error", async (): Promise<void> =>
        {
            const errorMessage = "DB connection failed";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update user with error:  ${errorMessage}`)
            );
        });

        it("should throw ServerError if password generation fails", async (): Promise<void> =>
        {
            const errorMessage = "Password hashing failed";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${errorMessage}`)
            );

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);
        });

        it("should update password correctly when password is provided", async (): Promise<void> =>
        {
            const hashedPassword = "hashedpassword123";

            (UserDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(service, "validateOutput").mockReturnValue({
                ...createdUser,
                password: hashedPassword
            });

            const generatePasswordSpy = jest.spyOn(PasswordUtils, "generatePassword").mockResolvedValue({
                password: body.password,
                hashedPassword: hashedPassword
            });

            jest.spyOn(ImageUtils, "updateImage").mockResolvedValue("new-image.jpg");

            const updatedUser = await service.update(body);

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);

            expect(updatedUser.password).toBe(hashedPassword);

            expect(mockUser.update).toHaveBeenCalled();
        });

        it("should successfully update the user and return updated data", async (): Promise<void> =>
        {
            jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

            (ImageUtils.updateImage as jest.Mock).mockResolvedValue("new-image.jpg");

            await service.update(body);

            expect(mockUser.update).toHaveBeenCalledWith({
                name: body.name,
                image: "new-image.jpg",
                "password": "hashedpassword123"
            });
            expect(mockUser.toJSON).toHaveBeenCalled();
            expect(ImageUtils.deleteImage).toHaveBeenCalled();
        });
    });

    describe("fetchByID", (): void =>
    {
        it("should return the user on successful fetch", async (): Promise<void> =>
        {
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

        it("should throw an error if fetching the user fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const errorMessage = "Database connection error";
            (User.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get user by id with error:  ${errorMessage}`)
            );

            expect(User.findByPk).toHaveBeenCalledWith(body.id, {});
        });
    });

    describe("fetchAll", (): void =>
    {
        const params = { page: 1, size: 10 };
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should return paginated user data on successful fetch", async (): Promise<void> =>
        {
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
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await service.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should return empty result if no user match the filters", async (): Promise<void> =>
        {
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { first_name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<IUser>);

            const result: IPaginatedResult<IUser> = await service.fetchAll(params, options);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                User,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });

        it("should throw a ServerError if fetching users fails", async (): Promise<void> =>
        {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(service.fetchAll(params, options)).rejects.toThrow(ServerError);

            await expect(service.fetchAll(params, options)).rejects.toThrow(
                "Failed to get all users with error:  Database error"
            );

            expect(PaginationUtils.paginate).toHaveBeenCalled();
        });
    });

    describe("fetchByEmail", (): void =>
    {
        const body = { email: "john.doe@example.com" };

        it("should throw ServerError if fetching by email fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the user on successful fetch", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });

            (User.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });
            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            await service.fetchByEmail(body);

            expect(User.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({
                error: { message: "Invalid email format" }
            });

            await expect(service.fetchByEmail(body)).rejects.toThrowError(
                new ValidationError(ValidationError.INPUT, "Invalid email format")
            );

            expect(UserDataValidator.validateFetchUserByEmailRequestBody).toHaveBeenCalledWith(body);
        });

        it("should return null if no user is found and shouldThrow is false", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByEmail(body, false);

            expect(result).toBeNull();

            expect(User.findOne).toHaveBeenCalledWith({ where: { email: body.email } });
        });

        it("should throw ServerError if no user is found", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchByGoogleId", (): void =>
    {
        const body = { google_id: "google-id-123" };

        it("should throw ServerError if fetching by Google ID fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });

        it("should return the reviewer on successful fetch", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });

            (User.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdUser)
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdUser);

            await service.fetchByGoogleId(body);

            expect(User.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                error: {
                    message: "Invalid Google ID format"
                }
            });

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);

            expect(UserDataValidator.validateFetchUserByGoogleIdRequestBody).toHaveBeenCalledWith(body);
        });

        it("should return null if no user is found and shouldThrow is false", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (User.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByGoogleId(body, false);

            expect(result).toBeNull();

            expect(UserDataValidator.validateFetchUserByGoogleIdRequestBody).toHaveBeenCalledWith(body);
            expect(User.findOne).toHaveBeenCalledWith({ where: { google_id: body.google_id } });
        });

        it("should throw ServerError if no user is found", async (): Promise<void> =>
        {
            (UserDataValidator.validateFetchUserByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
            (User.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });
    });
});

function Enforce(): void
{
}
