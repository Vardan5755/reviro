import {RedirectControllerImpl} from "@modules/public-access/controllers/impl/RedirectControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";
import {NextFunction, Request, Response} from "express";
import {RedirectServiceImpl} from "@modules/public-access/services/impl/RedirectServiceImpl";
import {RedirectController} from "@modules/public-access/controllers/RedirectController";
import {ServiceResponse} from "@utils/response/ServiceResponse";

jest.mock("@modules/public-access/services/impl/RedirectServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    resolveRedirect: jest.fn()
};

const mockReq = {body: {}, params: {}, query: {}} as unknown as Request;
const mockRes = {status: jest.fn().mockReturnThis(), json: jest.fn()} as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe("RedirectControllerImpl", (): void => {
    let controller: RedirectControllerImpl;

    beforeEach((): void => {
        jest.clearAllMocks();
        (RedirectServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = RedirectControllerImpl.getInstance() as RedirectControllerImpl;
    });

    describe("Singleton enforcement", (): void => {
        it("should return the same instance", (): void => {
            const instance1: RedirectController = RedirectControllerImpl.getInstance();
            const instance2: RedirectController = RedirectControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): any => new (RedirectControllerImpl as any)(mockService, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("redirectHandler", (): void => {
        it("should call service.create and handle success", async (): Promise<void> => {
            mockService.resolveRedirect.mockResolvedValue({id: 1});
            await controller.redirectHandler(mockReq, mockRes, mockNext);

            expect(mockService.resolveRedirect).toHaveBeenCalledWith(mockReq.body);
        });

        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Create Error");
            mockService.resolveRedirect.mockRejectedValue(error);
            await controller.redirectHandler(mockReq, mockRes, mockNext);

            expect(mockService.resolveRedirect).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});
