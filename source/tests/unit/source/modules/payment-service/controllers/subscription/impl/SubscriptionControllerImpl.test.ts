import { SubscriptionControllerImpl } from "@modules/payment-service/controllers/subscription/impl/SubscriptionControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { SubscriptionServiceImpl } from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import { SubscriptionController } from "@modules/payment-service/controllers/subscription/SubscriptionController";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    fetchByLocationId: jest.fn(),
    fetchByCompanyId:jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("SubscriptionControllerImpl", (): void =>
{
    let controller: SubscriptionControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (SubscriptionServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = SubscriptionControllerImpl.getInstance() as SubscriptionControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: SubscriptionController = SubscriptionControllerImpl.getInstance();
            const instance2: SubscriptionController = SubscriptionControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (SubscriptionControllerImpl as any)(mockService, (): void =>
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
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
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
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1, name: "Updated" });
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

    describe("fetchAllHandler", (): void =>
    {
        it("should call service.fetchAll and handle success", async (): Promise<void> =>
        {
            mockService.fetchAll.mockResolvedValue({ data: [], pages: {} });
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchAll).toHaveBeenCalledWith(mockReq.query);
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

    describe("fetchByCompanyIdHandler", (): void =>
    {
        it("should call service.fetchByCompanyIdHandler and handle success", async (): Promise<void> =>
        {
            mockService.fetchByCompanyId.mockResolvedValue({ id: 1 });
            await controller.fetchByCompanyIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchByCompanyId).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Fetch Error");
            mockService.fetchByCompanyId.mockRejectedValue(error);
            await controller.fetchByCompanyIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("handleSuccessResponse", () =>
    {
        it("should handle response with pagination", () =>
        {
            const mockOutcome = { data: [
                "item1",
                "item2"
            ], pages: 2 };

            const mockServiceResponse = {
                setStatus: jest.fn().mockReturnThis(),
                setOutcome: jest.fn().mockReturnThis(),
                send: jest.fn()
            };
            (ServiceResponse as jest.Mock).mockReturnValue(mockServiceResponse);

            controller.handleSuccessResponse(mockRes, mockOutcome, true);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(mockOutcome.data, mockOutcome.pages);
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });
});
