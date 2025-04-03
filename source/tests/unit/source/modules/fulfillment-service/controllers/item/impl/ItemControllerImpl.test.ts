import {ItemControllerImpl} from "@modules/fulfillment-service/controllers/item/impl/ItemControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";
import {NextFunction, Request, Response} from "express";
import {constants as HttpStatuses} from "node:http2";
import {ItemServiceImpl} from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import {ItemController} from "@modules/fulfillment-service/controllers/item/ItemController";
import {ServiceResponse} from "@utils/response/ServiceResponse";
import {InventoryServiceImpl} from "@modules/fulfillment-service/services/item/impl/InventoryServiceImpl";

jest.mock("@modules/fulfillment-service/services/item/impl/ItemServiceImpl");
jest.mock("@modules/fulfillment-service/services/item/impl/InventoryServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
};

const mockInventoryService = {
    fetchAll: jest.fn(),
    fetchInventoryByIds: jest.fn(),
}

const mockReq = {body: {}, params: {}, query: {}} as unknown as Request;
const mockRes = {status: jest.fn().mockReturnThis(), json: jest.fn()} as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("ItemControllerImpl", (): void => {
    let controller: ItemControllerImpl;

    beforeEach((): void => {
        jest.clearAllMocks();
        (ItemServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        (InventoryServiceImpl.getInstance as jest.Mock).mockReturnValue(mockInventoryService);
        controller = ItemControllerImpl.getInstance() as ItemControllerImpl;
    });

    describe("Singleton enforcement", (): void => {
        it("should return the same instance", (): void => {
            const instance1: ItemController = ItemControllerImpl.getInstance();
            const instance2: ItemController = ItemControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): any => new (ItemControllerImpl as any)(mockService, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("createHandler", (): void => {
        it("should call service.create and handle success", async (): Promise<void> => {
            mockService.create.mockResolvedValue({id: 1});
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Create Error");
            mockService.create.mockRejectedValue(error);
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("deleteHandler", (): void => {
        it("should call service.delete and handle success", async (): Promise<void> => {
            mockService.delete.mockResolvedValue({success: true});
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockService.delete).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({success: true});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Delete Error");
            mockService.delete.mockRejectedValue(error);
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("updateHandler", (): void => {
        it("should commit the transaction on success", async (): Promise<void> => {
            mockService.update.mockResolvedValue({id: 1, name: "Updated"});

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1, name: "Updated"});
        });

        it("should rollback the transaction on error", async (): Promise<void> => {
            const error = new Error("Update Error");
            mockService.update.mockRejectedValue(error);

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchByIdHandler", (): void => {
        it("should call service.fetchById and handle success", async (): Promise<void> => {
            mockService.fetchById.mockResolvedValue({id: 1});
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchById).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockService.fetchById.mockRejectedValue(error);
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchInventoryByIdsHandler", (): void => {
        it("should call service.fetchById and handle success", async (): Promise<void> => {
            mockInventoryService.fetchInventoryByIds.mockResolvedValue({id: 1});
            await controller.fetchInventoryByIdsHandler(mockReq, mockRes, mockNext);

            expect(mockInventoryService.fetchInventoryByIds).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockInventoryService.fetchInventoryByIds.mockRejectedValue(error);
            await controller.fetchInventoryByIdsHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchInventoryHandler", (): void => {
        it("should call service.fetchInventoryHandler and handle success", async (): Promise<void> => {
            mockInventoryService.fetchAll.mockResolvedValue({data: [], pages: {}});
            await controller.fetchInventoryHandler(mockReq, mockRes, mockNext);

            expect(mockInventoryService.fetchAll).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith([], {});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockInventoryService.fetchAll.mockRejectedValue(error);
            await controller.fetchInventoryHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchAllHandler", (): void => {
        it("should call service.fetchAll and handle success", async (): Promise<void> => {
            mockService.fetchAll.mockResolvedValue({data: [], pages: {}});
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchAll).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith([], {});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch All Error");
            mockService.fetchAll.mockRejectedValue(error);
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});
