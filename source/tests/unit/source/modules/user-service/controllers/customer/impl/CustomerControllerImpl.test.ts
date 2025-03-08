import { CustomerControllerImpl } from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { CustomerController } from "@modules/user-service/controllers/customer/CustomerController";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    onboard: jest.fn(),
    selfOnboard: jest.fn(),
    resendOnboardingEmail: jest.fn(),
    fetchCurrentStateByEmail: jest.fn(),
    buildSelfOnboardingURL: jest.fn()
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

describe("CustomerControllerImpl", (): void =>
{
    let controller: CustomerControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = CustomerControllerImpl.getInstance() as CustomerControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: CustomerController = CustomerControllerImpl.getInstance();
            const instance2: CustomerController = CustomerControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (CustomerControllerImpl as any)(mockService, (): void =>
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

    describe("onboardHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.onboard.mockResolvedValue({ id: 1 });
            await controller.onboardHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.onboard).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.onboard.mockRejectedValue(error);
            await controller.onboardHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.onboard).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("selfOnboardHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.selfOnboard.mockResolvedValue({ id: 1 });
            await controller.selfOnboardHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.selfOnboard).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.selfOnboard.mockRejectedValue(error);
            await controller.selfOnboardHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.selfOnboard).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchCurrentStateByIdHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.fetchCurrentStateByEmail.mockResolvedValue({ id: 1 });
            await controller.fetchCurrentStateByIdHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.fetchCurrentStateByEmail).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.fetchCurrentStateByEmail.mockRejectedValue(error);
            await controller.fetchCurrentStateByIdHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.fetchCurrentStateByEmail).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("buildSelfOnboardingURLHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.buildSelfOnboardingURL.mockResolvedValue({ id: 1 });
            await controller.buildSelfOnboardingURLHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.buildSelfOnboardingURL).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.buildSelfOnboardingURL.mockRejectedValue(error);
            await controller.buildSelfOnboardingURLHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.buildSelfOnboardingURL).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("selfOnboardHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.resendOnboardingEmail.mockResolvedValue({ id: 1 });
            await controller.resendOnboardingEmailHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.resendOnboardingEmail).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle errors and call next", async (): Promise<void> =>
        {
            const error = new Error("Create Error");
            mockService.resendOnboardingEmail.mockRejectedValue(error);
            await controller.resendOnboardingEmailHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.resendOnboardingEmail).toHaveBeenCalled();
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
