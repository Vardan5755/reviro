import { ItemRouter } from "@modules/fulfillment-service/routes/item/ItemRouter";
import { ItemControllerImpl } from "@modules/fulfillment-service/controllers/item/impl/ItemControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import express from "express";

describe("ItemRouter", (): void =>
{
    let mockController: jest.Mocked<ItemControllerImpl>;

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

        ItemRouter.getInstance();

        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): ItemRouter => new ItemRouter(mockController, (): void =>
        {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: ItemRouter = ItemRouter.getInstance();
        const instance2: ItemRouter = ItemRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        const routerInstance: ItemRouter = ItemRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(ItemRouter);
    });
});
