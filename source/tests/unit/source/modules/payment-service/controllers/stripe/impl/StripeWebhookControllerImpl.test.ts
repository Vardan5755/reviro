import { StripeWebhookControllerImpl } from "@modules/payment-service/controllers/stripe/impl/StripeWebhookControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { StripeWebhookServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeWebhookServiceImpl";
import { StripeWebhookController } from "@modules/payment-service/controllers/stripe/StripeWebhookController";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@modules/payment-service/services/stripe/impl/StripeWebhookServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    handleWebhook: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {}, headers: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("StripeWebhookControllerImpl", (): void =>
{
    let controller: StripeWebhookControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (StripeWebhookServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = StripeWebhookControllerImpl.getInstance() as StripeWebhookControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: StripeWebhookController = StripeWebhookControllerImpl.getInstance();
            const instance2: StripeWebhookController = StripeWebhookControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (StripeWebhookControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("createStripeCustomerHandler", (): void =>
    {
        it("should call service.createStripeCustomerHandler and handle success", async (): Promise<void> =>
        {
            mockService.handleWebhook.mockResolvedValue({ id: 1 });
            await controller.handleWebhook(mockReq, mockRes, mockNext);

            expect(mockService.handleWebhook).toHaveBeenCalledWith({});
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({});
            expect(mockServiceResponse.send).toHaveBeenCalled();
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

            controller.handleSuccessResponse(mockRes, mockOutcome, HttpStatuses.HTTP_STATUS_OK);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({
                data: mockOutcome.data,
                pages: mockOutcome.pages
            });

            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });
});
