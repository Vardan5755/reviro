import { UserRouter } from "@modules/user-service/routes/user/UserRouter";
import { UserControllerImpl } from "@modules/user-service/controllers/user/impl/UserControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import express from "express";

describe("UserRouter", (): void =>
{
    let mockController: jest.Mocked<UserControllerImpl>;

    beforeEach((): void =>
    {
        mockController = {
            fetchAllHandler: jest.fn(),
            createHandler: jest.fn(),
            fetchByIdHandler: jest.fn(),
            updateHandler: jest.fn(),
            deleteHandler: jest.fn()
        } as any;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should apply middlewares and handlers correctly", (): void =>
    {
        const mockRouter = {
            use: jest.fn(),
            route: jest.fn().mockReturnValue({
                all: jest.fn().mockReturnThis(),
                get: jest.fn().mockReturnThis(),
                post: jest.fn().mockReturnThis(),
                put: jest.fn().mockReturnThis(),
                delete: jest.fn().mockReturnThis()
            })
        };

        jest.spyOn(express, "Router").mockReturnValue(mockRouter as any);

        jest.spyOn(UserControllerImpl, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        UserRouter.getInstance();

        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
        expect(mockRouter.route).toHaveBeenCalledWith("/resend-email/:id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): UserRouter => new UserRouter(mockController, (): void =>
        {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: UserRouter = UserRouter.getInstance();
        const instance2: UserRouter = UserRouter.getInstance();
        expect(instance1).toBe(instance2);
    });
});
