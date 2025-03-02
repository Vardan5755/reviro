import { TemplateControllerImpl } from "@modules/location-service/controllers/template/impl/TemplateControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import {
    TemplateController
} from "@modules/location-service/controllers/template/TemplateController";
import { NextFunction, Request, Response } from "express";
import {
    TemplateServiceImpl
} from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { constants as HttpStatuses } from "node:http2";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@utils/response/ServiceResponse", () =>
{
    return {
        ServiceResponse: jest.fn().mockImplementation(function (): void
        {
            this.setOutcome = jest.fn().mockReturnThis();
            this.setStatus = jest.fn().mockReturnThis();
            this.send = jest.fn().mockReturnThis();
        })
    };
});
jest.mock("@config/db/PostgresManager");
jest.mock("@modules/location-service/services/template/impl/TemplateServiceImpl");

const mockService = {
    fetchByLocationId: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

describe("TemplateControllerImpl", (): void =>
{
    let controller: TemplateControllerImpl;
    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (TemplateServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = TemplateControllerImpl.getInstance() as TemplateControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: TemplateController = TemplateControllerImpl.getInstance();
            const instance2: TemplateController = TemplateControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): any => new (TemplateControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("fetchByLocationIdHandler", (): void =>
    {
        it("should handle successful fetch by location ID", async (): Promise<void> =>
        {
            mockService.fetchByLocationId.mockResolvedValue({ id: 1 });

            await controller.fetchByLocationId(mockReq, mockRes, mockNext);

            expect(mockService.fetchByLocationId).toHaveBeenCalled();
        });

        it("should handle errors during fetch by location ID", async (): Promise<void> =>
        {
            const error = new Error("Fetch by company ID error");
            mockService.fetchByLocationId.mockRejectedValue(error);
            await controller.fetchByLocationId(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });

        it("should handle successful response with pagination", async (): Promise<void> =>
        {
            const outcome = {
                data: [
                    { id: 1 },
                    { id: 2 }
                ],
                pages: 3
            };

            controller.handleSuccessResponse(mockRes, outcome, true);

            expect(ServiceResponse).toHaveBeenCalledTimes(1);

            const serviceResponseMock = ServiceResponse as jest.Mock;

            expect(serviceResponseMock.mock.instances[0].setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);

            expect(serviceResponseMock.mock.instances[0].setOutcome).toHaveBeenCalledWith(outcome.data, outcome.pages);

            expect(serviceResponseMock.mock.instances[0].send).toHaveBeenCalled();
        });
    });
});
