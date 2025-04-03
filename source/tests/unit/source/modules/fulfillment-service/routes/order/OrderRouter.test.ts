import {OrderRouter} from "@modules/fulfillment-service/routes/order/OrderRouter";
import {OrderControllerImpl} from "@modules/fulfillment-service/controllers/order/impl/OrderControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";
import express from "express";

describe("OrderRouter", (): void => {
    let mockController: jest.Mocked<OrderControllerImpl>;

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

        OrderRouter.getInstance();

        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
    });

    it("should throw an error when instantiated directly", (): void => {
        expect((): OrderRouter => new OrderRouter(mockController, (): void => {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void => {
        const instance1: OrderRouter = OrderRouter.getInstance();
        const instance2: OrderRouter = OrderRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void => {
        const routerInstance: OrderRouter = OrderRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(OrderRouter);
    });
});
