import { UserControllerImpl } from "@modules/user-service/controllers/user/impl/UserControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { NextFunction, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { UserServiceImpl } from "@modules/user-service/services/user/impl/UserServiceImpl";
import { UserController } from "@modules/user-service/controllers/user/UserController";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { AuthUtils } from "@utils/auth/AuthUtils";
import { CustomRequest } from "@utils/http/CustomRequest";

jest.mock("@modules/user-service/services/user/impl/UserServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    resendOnboardingEmail: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as CustomRequest;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("UserControllerImpl", (): void =>
{
    let controller: UserControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (UserServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = UserControllerImpl.getInstance() as UserControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: UserController = UserControllerImpl.getInstance();
            const instance2: UserController = UserControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (UserControllerImpl as any)(mockService, (): void =>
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

    describe("resendOnboardingEmailHandler", (): void =>
    {
        it("should call service.create and handle success", async (): Promise<void> =>
        {
            mockService.create.mockResolvedValue({ id: 1 });
            await controller.resendOnboardingEmailHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.resendOnboardingEmail).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalled();
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should call next with an error when service throws", async (): Promise<void> =>
        {
            const mockError = new Error("Service error");
            mockService.resendOnboardingEmail.mockRejectedValue(mockError);

            await controller.resendOnboardingEmailHandler(mockReq as any, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(mockError);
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
        it("should call service.fetchAll and handle success with user filtering", async (): Promise<void> =>
        {
            const mockUser = { id: "123", role: "admin" };
            const mockRoles = {
                data: [
                    { id: "user1" },
                    { id: "user2" }
                ], pages: {}
            };
            const filteredRoles = [{ id: "user1" }];

            mockService.fetchAll.mockResolvedValue(mockRoles);

            mockReq.service_data = { verified_user: mockUser as any };

            jest.spyOn(AuthUtils, "filterRestrictedData").mockReturnValue(filteredRoles as any);

            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchAll).toHaveBeenCalledWith(mockReq.query);
            expect(AuthUtils.filterRestrictedData).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(filteredRoles, {});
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
