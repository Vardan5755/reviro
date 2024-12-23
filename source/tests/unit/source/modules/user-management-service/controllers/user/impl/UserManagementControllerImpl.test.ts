import User from "@config/db/models/User";
import { InstantiationError } from "@errors/InstantiationError";
import {
    UserControllerImpl
} from "@modules/user-service/controllers/user/impl/UserControllerImpl";
import {
    UserController
} from "@modules/user-service/controllers/user/UserController";
import { IUser } from "@modules/user-service/services/io/IUser";
import { UserService } from "@modules/user-service/services/user/UserService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { NextFunction, Request, Response } from "express";

jest.mock("bcrypt", () => ({
    hash: jest.fn()
}));

jest.mock("@config/db/models/User", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                password: "12334",
                email: "john.doe@example.com",
                google_id: "123",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                password: "12334",
                email: "john.doe@example.com",
                google_id: "123",
                created_at: Date.now(),
                updated_at: Date.now()
            }),
            update: jest.fn().mockResolvedValue({
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                password: "12334",
                email: "john.doe@example.com",
                google_id: "123",
                created_at: Date.now(),
                updated_at: Date.now()
            }),
            destroy: jest.fn().mockReturnValue({
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        first_name: "John",
                        last_name: "Doe",
                        password: "12334",
                        email: "john.doe@example.com",
                        google_id: "123",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ],
            count: 1
        })
    };
});

jest.mock("@modules/user-service/services/user/UserService");

jest.mock("@utils/file/FileUtils");

const mockUser: IUser = {
    user_id: "123",
    first_name: "John",
    last_name: "Doe",
    password: "12334",
    email: "john.doe@example.com",
    google_id: "123",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("UserControllerImpl", (): void =>
{
    let controller: UserControllerImpl;
    let serviceMock: jest.Mocked<UserService>;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach((): void =>
    {
        serviceMock = {
            create: jest.fn(),
            delete: jest.fn(),
            update: jest.fn(),
            fetchById: jest.fn(),
            fetchAll: jest.fn(),
            findByPk: jest.fn()
        } as unknown as jest.Mocked<UserService>;

        req = {
            body: {},
            params: {},
            query: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            send: jest.fn(),
            json: jest.fn()
        };
        next = jest.fn();

        controller = UserControllerImpl.getInstance() as UserControllerImpl;
    });

    it("should throw InstantiationError if instantiated directly without enforce", (): void =>
    {
        expect((): UserControllerImpl => new UserControllerImpl(serviceMock, undefined as any)).toThrow(InstantiationError);
    });

    it("should return a singleton instance", (): void =>
    {
        const instance1: UserController = UserControllerImpl.getInstance();
        const instance2: UserController = UserControllerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    describe("createHandler", (): void =>
    {
        it("should handle user creation successfully", async (): Promise<void> =>
        {
            serviceMock.create.mockResolvedValue(mockUser);

            req.body = mockUser;

            jest.spyOn(UserControllerImpl.prototype, "handleSuccessResponse")

                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201).send(mockUser);
                });

            await controller.createHandler(req as Request, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalledWith(mockUser);
        });
    });

    describe("deleteHandler", (): void =>
    {
        it("should handle user deletion successfully", async (): Promise<void> =>
        {
            const mockResponse = {
                id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
            };
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(UserControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send(mockResponse);
                });

            serviceMock.delete.mockResolvedValue(mockResponse);

            await controller.deleteHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("updateHandler", (): void =>
    {
        it("should handle user update successfully", async (): Promise<void> =>
        {
            serviceMock.update.mockResolvedValue(mockUser);

            req.body = { first_name: "Artur" };
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(UserControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.updateHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchByIdHandler", (): void =>
    {
        it("should handle fetching a user by ID successfully", async (): Promise<void> =>
        {
            serviceMock.fetchById.mockResolvedValue(mockUser);
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(UserControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.fetchByIdHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchAllHandler", (): void =>
    {
        it("should call next with error on failure", async (): Promise<void> =>
        {
            const mockError = new Error("\"pages.total_items\" is required");
            mockError.name = "ValidationError";

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(mockError);
        });

        it("should handle fetching all users successfully", async (): Promise<void> =>
        {
            const mockResult: IPaginatedResult<any> = {
                data: [{ id: "123", name: "John Doe" }],
                pages: {
                    current: 1,
                    hasNext: false,
                    hasPrev: false,
                    next: 0,
                    prev: 0,
                    total_pages: 1,
                    total_items: 1
                }
            };

            jest.spyOn(UserControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            req.query = { page: "1", limit: "10" };

            serviceMock.fetchAll.mockResolvedValue(mockResult);

            (User.count as jest.Mock).mockResolvedValue(1);

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });
});
