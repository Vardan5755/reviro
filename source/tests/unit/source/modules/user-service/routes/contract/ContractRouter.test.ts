import { ContractRouter } from "@modules/user-service/routes/contract/ContractRouter";
import { ContractControllerImpl } from "@modules/user-service/controllers/contract/impl/ContractControllerImpl";
import { LocationRouterSelf } from "@modules/location-service/routes/location/LocationRouterSelf";
import { InstantiationError } from "@errors/InstantiationError";
import express from "express";

describe("ContractRouter", (): void =>
{
    let mockController: jest.Mocked<ContractControllerImpl>;

    beforeEach((): void =>
    {
        mockController = {
            fetchAllHandler: jest.fn(),
            createHandler: jest.fn(),
            fetchByIdHandler: jest.fn(),
            fetchByEmailHandler: jest.fn()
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

        jest.spyOn(LocationRouterSelf, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        ContractRouter.getInstance();

        expect(mockRouter.use).toHaveBeenCalledWith("/webhook", expect.anything());
        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:email");
        expect(mockRouter.route).toHaveBeenCalledWith("/single/:id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): ContractRouter => new ContractRouter(mockController, (): void =>
        {})).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: ContractRouter = ContractRouter.getInstance();
        const instance2: ContractRouter = ContractRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        jest.spyOn(LocationRouterSelf, "getInstance").mockReturnValue({ getRouter: jest.fn() } as any);

        const routerInstance: ContractRouter = ContractRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(ContractRouter);
    });
});
