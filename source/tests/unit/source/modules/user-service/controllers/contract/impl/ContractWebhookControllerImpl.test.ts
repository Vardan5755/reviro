import { NextFunction, Request, Response } from "express";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { ContractWebhookControllerImpl } from "@modules/user-service/controllers/contract/impl/ContractWebhookControllerImpl";
import { ContractWebhookServiceImpl } from "@modules/user-service/services/contract/impl/ContractWebhookServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
// import {constants as HttpStatuses} from "http2";
import {
    ContractWebhookController
} from "@modules/user-service/controllers/contract/ContractWebhookController";
const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

jest.mock("@modules/user-service/services/contract/impl/ContractWebhookServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

const mockService = {
    handleWebhook: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    fetchByCompanyId: jest.fn(),
    fetchByLocationId: jest.fn(),
    fetchByEmail: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("ContractWebhookControllerImpl", (): void =>
{
    let controller: ContractWebhookControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (ContractWebhookServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = ContractWebhookControllerImpl.getInstance() as ContractWebhookControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ContractWebhookController = ContractWebhookControllerImpl.getInstance();
            const instance2: ContractWebhookController = ContractWebhookControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (ContractWebhookControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("handleWebhook", (): void =>
    {
        it("should call service.create and handle success with image", async (): Promise<void> =>
        {
            mockService.handleWebhook.mockResolvedValue({ id: 1 });

            const mockReqWithImage = {
                body: {
                    image: "base64string",
                    otherField: "someValue"
                }
            };

            await controller.handleWebhook(mockReqWithImage as Request, mockRes, mockNext);

            expect(mockService.handleWebhook).toHaveBeenCalledWith(mockReqWithImage.body);
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.handleWebhook.mockRejectedValue(error);
            await controller.handleWebhook(mockReq, mockRes, mockNext);

            expect(mockService.handleWebhook).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});
