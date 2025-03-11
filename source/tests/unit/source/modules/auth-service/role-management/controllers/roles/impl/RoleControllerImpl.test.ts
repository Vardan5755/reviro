import { InstantiationError } from "@errors/InstantiationError";
import { RoleControllerImpl } from "@modules/auth-service/role-management/controllers/roles/impl/RoleControllerImpl";
import { RoleController } from "@modules/auth-service/role-management/controllers/roles/RoleController";
import { RoleServiceImpl } from "@modules/auth-service/role-management/services/roles/impl/RoleServiceImpl";
import { CustomRequest } from "@utils/http/CustomRequest";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { AuthUtils } from "@utils/auth/AuthUtils";

jest.mock("@modules/auth-service/role-management/services/roles/impl/RoleServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn()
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

describe("RoleControllerImpl", (): void =>
{
    let controller: RoleControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (RoleServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = RoleControllerImpl.getInstance() as RoleControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: RoleController = RoleControllerImpl.getInstance();
            const instance2: RoleController = RoleControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (RoleControllerImpl as any)(mockService, (): void =>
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
                    { id: "role1" },
                    { id: "role2" }
                ], pages: {}
            };
            const filteredRoles = [{ id: "role1" }];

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
