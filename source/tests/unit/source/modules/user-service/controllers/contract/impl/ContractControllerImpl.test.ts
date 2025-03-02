import { NextFunction, Request, Response } from "express";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { ContractControllerImpl } from "@modules/user-service/controllers/contract/impl/ContractControllerImpl";
import { ContractServiceImpl } from "@modules/user-service/services/contract/impl/ContractServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { constants as HttpStatuses } from "http2";
import { ContractController } from "@modules/user-service/controllers/contract/ContractController";
const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

jest.mock("@modules/user-service/services/contract/impl/ContractServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    fetchByCompanyId: jest.fn(),
    fetchByLocationId: jest.fn(),
    fetchByEmail: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("ContractControllerImpl", (): void =>
{
    let controller: ContractControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (ContractServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = ContractControllerImpl.getInstance() as ContractControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ContractController = ContractControllerImpl.getInstance();
            const instance2: ContractController = ContractControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (ContractControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("createHandler", (): void =>
    {
        it("should call service.create and handle success with image", async (): Promise<void> =>
        {
            mockService.create.mockResolvedValue({ id: 1 });

            const mockReqWithImage = {
                body: {
                    image: "base64string",
                    otherField: "someValue"
                }
            };

            await controller.createHandler(mockReqWithImage as Request, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalledWith(mockReqWithImage.body);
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

    describe("fetchByEmailHandler", (): void =>
    {
        it("should call service.fetchById and handle success", async (): Promise<void> =>
        {
            mockService.fetchByEmail.mockResolvedValue({ id: 1 });
            await controller.fetchByEmailHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchByEmail).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Fetch Error");
            mockService.fetchByEmail.mockRejectedValue(error);
            await controller.fetchByEmailHandler(mockReq, mockRes, mockNext);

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
