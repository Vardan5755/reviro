import { PermissionRouter } from "@modules/auth-service/role-management/routes/permission/PermissionRouter";
import { GroupControllerImpl } from "@modules/auth-service/role-management/controllers/groups/impl/GroupControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import express from "express";

describe("PermissionRouter", (): void =>
{
    let mockController: jest.Mocked<GroupControllerImpl>;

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

        PermissionRouter.getInstance();

        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): PermissionRouter => new PermissionRouter(mockController, (): void =>
        {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: PermissionRouter = PermissionRouter.getInstance();
        const instance2: PermissionRouter = PermissionRouter.getInstance();
        expect(instance1).toBe(instance2);
    });
});
