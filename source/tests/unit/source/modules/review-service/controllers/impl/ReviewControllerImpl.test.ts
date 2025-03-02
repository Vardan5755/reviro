import { PostgresManager } from "@config/db/PostgresManager";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewControllerImpl
} from "@modules/review-service/controllers/impl/ReviewControllerImpl";
import {
    ReviewController
} from "@modules/review-service/controllers/ReviewController";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";

jest.mock("@modules/review-service/services/impl/ReviewServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/image/ImageUtils");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    fetchByHeroboardId: jest.fn(),
    initiateFetchReviewsJob: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
} as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("ReviewControllerImpl", (): void =>
{
    let controller: ReviewControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (ReviewServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = ReviewControllerImpl.getInstance() as ReviewControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ReviewController = ReviewControllerImpl.getInstance();
            const instance2: ReviewController = ReviewControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (ReviewControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("createHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.create.mockResolvedValue({ id: 1 });
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.create.mockRejectedValue(error);
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("deleteHandler", (): void =>
    {
        it("should call service.delete and handle success", async (): Promise<void> =>
        {
            mockService.delete.mockResolvedValue({ success: true });
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockService.delete).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ success: true });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Delete Error");
            mockService.delete.mockRejectedValue(error);
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("updateHandler", (): void =>
    {
        it("should commit the transaction on success", async (): Promise<void> =>
        {
            mockService.update.mockResolvedValue({ id: 1, name: "Updated" });

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({
                id: 1,
                name: "Updated"
            });
        });

        it("should rollback the transaction on error", async (): Promise<void> =>
        {
            const error = new Error("Update Error");
            mockService.update.mockRejectedValue(error);

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchByIdHandler", (): void =>
    {
        it("should call service.fetchById and handle success", async (): Promise<void> =>
        {
            mockService.fetchById.mockResolvedValue({ id: 1 });
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchById).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Fetch Error");
            mockService.fetchById.mockRejectedValue(error);
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchByHeroboardIdHandler", (): void =>
    {
        it("should call service.fetchById and handle success", async (): Promise<void> =>
        {
            mockReq.params = { heroboard_id: "1" };

            const mockResponse = { id: 1 };
            mockService.fetchByHeroboardId.mockResolvedValue(mockResponse);

            await controller.fetchByHeroboardIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchByHeroboardId).toHaveBeenCalledWith({ heroboard_id: "1" });
            expect(mockServiceResponse.setOutcome).toHaveBeenCalled();
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Fetch Error");
            mockService.fetchByHeroboardId.mockRejectedValue(error);
            await controller.fetchByHeroboardIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("syncPlaceDetailsHandler", (): void =>
    {
        it("should commit the transaction on success", async (): Promise<void> =>
        {
            mockService.initiateFetchReviewsJob.mockResolvedValue({
                id: 1,
                name: "Updated"
            });
            const mockTransaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            };

            (PostgresManager.getInstance as jest.Mock).mockReturnValue({
                sequelize: { transaction: jest.fn().mockResolvedValue(mockTransaction) }
            });

            await controller.initiateFetchReviewsHandler(mockReq, mockRes, mockNext);

            expect(mockService.initiateFetchReviewsJob).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalled();
        });

        it("should rollback the transaction on error", async (): Promise<void> =>
        {
            const error = new Error("Update Error");
            mockService.initiateFetchReviewsJob.mockRejectedValue(error);
            const mockTransaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            };

            (PostgresManager.getInstance as jest.Mock).mockReturnValue({
                sequelize: { transaction: jest.fn().mockResolvedValue(mockTransaction) }
            });

            await controller.initiateFetchReviewsHandler(mockReq, mockRes, mockNext);

            expect(mockService.initiateFetchReviewsJob).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchAllHandler", (): void =>
    {
        it("should call service.fetchAll and handle success", async (): Promise<void> =>
        {
            mockService.fetchAll.mockResolvedValue({ data: [], pages: {} });
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchAll).toHaveBeenCalledWith(mockReq.query);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith([], {});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Fetch All Error");
            mockService.fetchAll.mockRejectedValue(error);
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});

