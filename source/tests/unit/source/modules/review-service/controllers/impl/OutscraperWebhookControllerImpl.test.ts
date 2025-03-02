import { InstantiationError } from "@errors/InstantiationError";
import {
    OutscraperWebhookControllerImpl
} from "@modules/review-service/controllers/impl/OutscraperWebhookControllerImpl";
import {
    OutscraperWebhookController
} from "@modules/review-service/controllers/OutscraperWebhookController";
import {
    OutscraperWebhookServiceImpl
} from "@modules/review-service/services/impl/OutscraperWebhookServiceImpl";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction } from "express";

jest.mock("@modules/review-service/services/impl/OutscraperWebhookServiceImpl");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    handleWebhook: jest.fn()
};

const mockReq = {
    body: {},
    params: {},
    query: {},
    cookies: {},
    signedCookies: {},
    get: jest.fn(),
    header: jest.fn()
} as any;

const mockRes = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
} as any;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("OutscraperWebhookControllerImpl", (): void =>
{
    let controller: OutscraperWebhookControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (OutscraperWebhookServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = OutscraperWebhookControllerImpl.getInstance() as OutscraperWebhookControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: OutscraperWebhookController = OutscraperWebhookControllerImpl.getInstance();
            const instance2: OutscraperWebhookController = OutscraperWebhookControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (OutscraperWebhookControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("handleWebhook", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.handleWebhook.mockResolvedValue({ id: 1 });
            await controller.handleWebhook(mockReq, mockRes, mockNext);

            expect(mockService.handleWebhook).toHaveBeenCalledWith(mockReq.body);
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
