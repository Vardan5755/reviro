import {HttpError} from "@errors/HttpError";
import {InstantiationError} from "@errors/InstantiationError";
import {StripeControllerImpl} from "@modules/payment-service/controllers/stripe/impl/StripeControllerImpl";
import {StripeController} from "@modules/payment-service/controllers/stripe/StripeController";
import {StripeServiceImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {ServiceResponse} from "@utils/response/ServiceResponse";
import {NextFunction, Request, Response} from "express";
import {constants as HttpStatuses} from "node:http2";
import process from "node:process";

jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    createStripeCustomer: jest.fn(),
    createOrUpdateCompanySubscription: jest.fn(),
    cancelStripeSubscription: jest.fn(),
    addPaymentMethod: jest.fn(),
    fetchInvoices: jest.fn(),
    getStripeCustomer: jest.fn(),
    getPrices: jest.fn(),
    getProductPrices: jest.fn()
};

const mockReq = {body: {}, params: {}, query: {}, get: jest.fn()} as unknown as Request;
const mockRes = {status: jest.fn().mockReturnThis(), json: jest.fn()} as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("StripeControllerImpl", (): void => {
    let controller: StripeControllerImpl;
    const mockId = "123";
    beforeEach((): void => {
        jest.clearAllMocks();
        (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = StripeControllerImpl.getInstance() as StripeControllerImpl;
    });

    describe("Singleton enforcement", (): void => {
        it("should return the same instance", (): void => {
            const instance1: StripeController = StripeControllerImpl.getInstance();
            const instance2: StripeController = StripeControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): any => new (StripeControllerImpl as any)(mockService, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("handleNotFound", (): void => {
        it("should handle not found error and return the correct status and message", (): void => {
            controller["handleNotFound"](mockRes, mockId);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(new HttpError(HttpError.NOT_FOUND, `Payment with id ${mockId} not found`));
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle not found error when no id is provided", (): void => {
            controller["handleNotFound"](mockRes);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(new HttpError(HttpError.NOT_FOUND, "Payment with id undefined not found"));
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });

    describe("createStripeCustomerHandler", (): void => {
        it("should call service.createStripeCustomerHandler and handle success", async (): Promise<void> => {
            mockService.createStripeCustomer.mockResolvedValue({id: 1});
            await controller.createStripeCustomerHandler(mockReq, mockRes, mockNext);

            expect(mockService.createStripeCustomer).toHaveBeenCalledWith({}, undefined, false);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Create Error");
            mockService.createStripeCustomer.mockRejectedValue(error);
            await controller.createStripeCustomerHandler(mockReq, mockRes, mockNext);

            expect(mockService.createStripeCustomer).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("createStripeSubscriptionHandler", (): void => {
        it("should call service.createStripeSubscriptionHandler and handle success", async (): Promise<void> => {
            mockService.createOrUpdateCompanySubscription.mockResolvedValue({success: true});
            await controller.createStripeSubscriptionHandler(mockReq, mockRes, mockNext);

            expect(mockService.createOrUpdateCompanySubscription).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Delete Error");
            mockService.createOrUpdateCompanySubscription.mockRejectedValue(error);
            await controller.createStripeSubscriptionHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("cancelStripeSubscriptionHandler", (): void => {
        it("should call service.cancelStripeSubscriptionHandler and handle success", async (): Promise<void> => {
            mockService.cancelStripeSubscription.mockResolvedValue({id: 1, name: "Updated"});

            await controller.cancelStripeSubscriptionHandler(mockReq, mockRes, mockNext);

            expect(mockService.cancelStripeSubscription).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1, name: "Updated"});
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Update Error");
            mockService.cancelStripeSubscription.mockRejectedValue(error);

            await controller.cancelStripeSubscriptionHandler(mockReq, mockRes, mockNext);

            expect(mockService.cancelStripeSubscription).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("addPaymentMethodHandler", (): void => {
        it("should call service.addPaymentMethodHandler and handle success", async (): Promise<void> => {
            const mockReq = {
                body: {},
                params: {return_url: process.env.FRONTEND_HOST},
                query: {},
                get: jest.fn()
            } as unknown as Request;
            mockService.addPaymentMethod.mockResolvedValue({id: 1});
            await controller.addPaymentMethodHandler(mockReq, mockRes, mockNext);

            expect(mockService.addPaymentMethod).toHaveBeenCalledWith({
                ...mockReq.params,
                return_url: process.env.FRONTEND_HOST
            });
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({url: {id: 1}});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockService.addPaymentMethod.mockRejectedValue(error);
            await controller.addPaymentMethodHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchInvoicesHandler", (): void => {
        it("should call service.fetchInvoicesHandler and handle success", async (): Promise<void> => {
            mockService.fetchInvoices.mockResolvedValue({data: [], pages: {}});
            await controller.fetchInvoicesHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchInvoices).toHaveBeenCalled();
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch All Error");
            mockService.fetchInvoices.mockRejectedValue(error);
            await controller.fetchInvoicesHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("getPricesHandler", (): void => {
        it("should call service.fetchById and handle success", async (): Promise<void> => {
            mockService.getPrices.mockResolvedValue({id: 1});
            await controller.getPricesHandler(mockReq, mockRes, mockNext);

            expect(mockService.getPrices).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockService.getPrices.mockRejectedValue(error);
            await controller.getPricesHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("getStripeCustomerHandler", (): void => {
        it("should call service.getStripeCustomerHandler and handle success", async (): Promise<void> => {
            mockService.getStripeCustomer.mockResolvedValue({id: 1});
            await controller.getStripeCustomerHandler(mockReq, mockRes, mockNext);

            expect(mockService.getStripeCustomer).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockService.getStripeCustomer.mockRejectedValue(error);
            await controller.getStripeCustomerHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });

        it("should call handleNotFound when customer is not found", async (): Promise<void> => {
            mockService.getStripeCustomer.mockResolvedValue(null);
            mockReq.params.id = mockId;

            await controller.getStripeCustomerHandler(mockReq, mockRes, mockNext);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(new HttpError(HttpError.NOT_FOUND, `Payment with id ${mockId} not found`));
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });
    });

    describe("getProductPricesHandler", (): void => {
        it("should call service.getStripeCustomerHandler and handle success", async (): Promise<void> => {
            mockService.getProductPrices.mockResolvedValue({id: 1});
            await controller.getProductPricesHandler(mockReq, mockRes, mockNext);

            expect(mockService.getProductPrices).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Fetch Error");
            mockService.getProductPrices.mockRejectedValue(error);
            await controller.getProductPricesHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("handleSuccessResponse", (): void => {
        it("should handle response with pagination", (): void => {
            const mockOutcome = {
                data: [
                    "item1",
                    "item2"
                ], pages: 2
            };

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
