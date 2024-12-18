import { NextFunction, Request, Response } from "express";
import {
    LocationMetricsControllerImpl
} from "@modules/location-service/controllers/metrics/impl/LocationMetricsControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { constants as HttpStatuses } from "node:http2";
import { LocationMetricsServiceImpl } from "@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl";
import { LocationMetricsController } from "@modules/location-service/controllers/metrics/LocationMetricsController";
import { ILocationMetrics } from "@modules/company-service/services/io/IMetrics";

jest.mock("@modules/location-service/services/metrics/impl/LocationMetricsServiceImpl");

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    fetchWithFilters: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

describe("LocationMetricsControllerImpl", (): void =>
{
    let controller: LocationMetricsControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (LocationMetricsServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = LocationMetricsControllerImpl.getInstance() as LocationMetricsControllerImpl;
    });

    afterEach((): void =>
    {
        jest.restoreAllMocks();
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should return the same instance on multiple calls to getInstance", (): void =>
        {
            const instance1: LocationMetricsController = LocationMetricsControllerImpl.getInstance();
            const instance2: LocationMetricsController = LocationMetricsControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (LocationMetricsControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("fetchByIdHandler", (): void =>
    {
        it("should call service.fetchById and send response successfully", async (): Promise<void> =>
        {
            const mockData = { id: 1 };
            mockService.fetchById.mockResolvedValueOnce(mockData);

            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchById).toHaveBeenCalledWith(mockReq.params);
            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockRes.json).toHaveBeenCalled();
        });

        it("should call next on service error", async (): Promise<void> =>
        {
            const error = new Error("Fetch Error");
            mockService.fetchById.mockRejectedValue(error);
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe("fetchWithFiltersHandler", (): void =>
    {
        it("should call service.fetchWithFilters and send response successfully", async (): Promise<void> =>
        {
            const mockData: ILocationMetrics = { id: "123" };
            mockService.fetchWithFilters = jest.fn().mockResolvedValue(mockData);

            await controller.fetchWithFiltersHandler(
                mockReq as Request,
                mockRes as Response,
                mockNext
            );

            expect(mockService.fetchWithFilters).toHaveBeenCalledWith({
                ...mockReq.query,
                ...mockReq.params
            });
            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockRes.json).toHaveBeenCalled();
        });

        it("should call next on service error", async (): Promise<void> =>
        {
            const mockError = new Error("Service error");
            mockService.fetchWithFilters = jest.fn().mockRejectedValue(mockError);

            await controller.fetchWithFiltersHandler(
                mockReq as Request,
                mockRes as Response,
                mockNext
            );

            expect(mockService.fetchWithFilters).toHaveBeenCalledWith({
                ...mockReq.query,
                ...mockReq.params
            });
            expect(mockNext).toHaveBeenCalledWith(mockError);
        });
    });

    describe("handleSuccessResponse", (): void =>
    {
        it("should handle success response without pagination", (): void =>
        {
            const mockData = { id: "123", name: "Location A" };
            controller.handleSuccessResponse(
                mockRes as Response,
                mockData,
                false
            );

            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockRes.json).toHaveBeenCalled();
        });

        it("should handle success response with pagination", (): void =>
        {
            const mockPaginatedData = {
                data: [{ id: "123" }],
                pages: { total: 1, current: 1 }
            };

            controller.handleSuccessResponse(
                mockRes as Response,
                mockPaginatedData,
                true
            );

            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockRes.json).toHaveBeenCalled();
        });
    });
});
