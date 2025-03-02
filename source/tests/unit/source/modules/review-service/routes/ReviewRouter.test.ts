import { ReviewRouter } from "@modules/review-service/routes/ReviewRouter";
import { ReviewControllerImpl } from "@modules/review-service/controllers/impl/ReviewControllerImpl";
import { LocationRouterSelf } from "@modules/location-service/routes/location/LocationRouterSelf";
import { InstantiationError } from "@errors/InstantiationError";
import express from "express";

describe("ReviewRouter", (): void =>
{
    let mockController: jest.Mocked<ReviewControllerImpl>;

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

        jest.spyOn(LocationRouterSelf, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        ReviewRouter.getInstance();

        expect(mockRouter.use).toHaveBeenCalledWith("/webhook", expect.anything());
        expect(mockRouter.route).toHaveBeenCalledWith("/");
        expect(mockRouter.route).toHaveBeenCalledWith("/create");
        expect(mockRouter.route).toHaveBeenCalledWith("/:id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): ReviewRouter => new ReviewRouter(mockController, (): void =>
        {})).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: ReviewRouter = ReviewRouter.getInstance();
        const instance2: ReviewRouter = ReviewRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        jest.spyOn(LocationRouterSelf, "getInstance").mockReturnValue({ getRouter: jest.fn() } as any);

        const routerInstance: ReviewRouter = ReviewRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(ReviewRouter);
    });
});
