import {CustomerRouter} from "@modules/user-service/routes/customer/CustomerRouter";
import {CustomerControllerImpl} from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import {CustomerRouterSelf} from "@modules/user-service/routes/customer/CustomerRouterSelf";
import {InstantiationError} from "@errors/InstantiationError";
import express from "express";

jest.mock("node-cron", () => ({
    schedule: jest.fn().mockReturnValue({
        start: jest.fn(),
        stop: jest.fn()
    })
}));


describe("CustomerRouter", (): void => {
    let mockController: jest.Mocked<CustomerControllerImpl>;

    beforeEach((): void => {
        mockController = {
            fetchAllHandler: jest.fn(),
            createHandler: jest.fn(),
            fetchByIdHandler: jest.fn(),
            updateHandler: jest.fn(),
            deleteHandler: jest.fn()
        } as any;
    });

    afterEach((): void => {
        jest.clearAllMocks();
        // @ts-ignore: Access private field for test reset
        CustomerRouter["instance"] = undefined;
    });

    it("should apply middlewares and handlers correctly", (): void => {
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

        jest.spyOn(CustomerRouterSelf, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        CustomerRouter.getInstance();

        expect(mockRouter.use).toHaveBeenCalledWith("/self", expect.anything());
        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
        expect(mockRouter.route).toHaveBeenCalledWith("/onboard");
    });

    it("should throw an error when instantiated directly", (): void => {
        expect((): CustomerRouter => new CustomerRouter(mockController, (): void => {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void => {
        const instance1: CustomerRouter = CustomerRouter.getInstance();
        const instance2: CustomerRouter = CustomerRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void => {
        jest.spyOn(CustomerRouterSelf, "getInstance").mockReturnValue({getRouter: jest.fn()} as any);

        const routerInstance: CustomerRouter = CustomerRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(CustomerRouter);
    });
});
