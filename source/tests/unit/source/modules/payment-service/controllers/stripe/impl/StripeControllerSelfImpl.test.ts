import { StripeControllerSelfImpl } from "@modules/payment-service/controllers/stripe/impl/StripeControllerSelfImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { StripeServiceSelfImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl";
import { StripeControllerSelf } from "@modules/payment-service/controllers/stripe/StripeControllerSelf";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { HttpError } from "@errors/HttpError";

jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    createStripeCheckoutSession: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {}, get:jest.fn() } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("StripeServiceSelfImpl", (): void =>
{
    let controller: StripeControllerSelfImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (StripeServiceSelfImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = StripeControllerSelfImpl.getInstance() as StripeControllerSelfImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: StripeControllerSelf = StripeControllerSelfImpl.getInstance();
            const instance2: StripeControllerSelf = StripeControllerSelfImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (StripeControllerSelfImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("handleNotFound", (): void =>
    {
        it("should handle not found error and return the correct status and message", (): void =>
        {
            const mockId = "123";

            controller["handleNotFound"](mockRes, mockId);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(new HttpError(HttpError.NOT_FOUND, `Payment with id ${mockId} not found`));
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle not found error when no id is provided", (): void =>
        {
            controller["handleNotFound"](mockRes);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(new HttpError(HttpError.NOT_FOUND, "Payment with id undefined not found"));
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });

    describe("createStripeCustomerHandler", (): void =>
    {
        it("should call service.createStripeCustomerHandler and handle success", async (): Promise<void> =>
        {
            mockService.createStripeCheckoutSession.mockResolvedValue({ id: 1 });
            await controller.createStripeCheckoutSessionHandler(mockReq, mockRes, mockNext);

            expect(mockService.createStripeCheckoutSession).toHaveBeenCalledWith({});
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.createStripeCheckoutSession.mockRejectedValue(error);
            await controller.createStripeCheckoutSessionHandler(mockReq, mockRes, mockNext);

            expect(mockService.createStripeCheckoutSession).toHaveBeenCalled();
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
