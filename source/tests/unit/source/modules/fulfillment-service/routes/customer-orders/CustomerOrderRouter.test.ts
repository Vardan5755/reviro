import {CustomerOrderRouter} from "@modules/fulfillment-service/routes/customer-order/CustomerOrderRouter";
import {
    CustomerOrderControllerImpl
} from "@modules/fulfillment-service/controllers/customer-order/impl/CustomerOrderControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";
import express from "express";

describe("CustomerOrderRouter", (): void => {
    let mockController: jest.Mocked<CustomerOrderControllerImpl>;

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

        CustomerOrderRouter.getInstance();

        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
    });

    it("should throw an error when instantiated directly", (): void => {
        expect((): CustomerOrderRouter => new CustomerOrderRouter(mockController, (): void => {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void => {
        const instance1: CustomerOrderRouter = CustomerOrderRouter.getInstance();
        const instance2: CustomerOrderRouter = CustomerOrderRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void => {
        const routerInstance: CustomerOrderRouter = CustomerOrderRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(CustomerOrderRouter);
    });
});
