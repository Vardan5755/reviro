import {
    CustomerSignupControllerImpl
} from "@modules/user-service/controllers/customer/impl/CustomerSignupControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";
import {NextFunction, Request, Response} from "express";
import {constants as HttpStatuses} from "node:http2";
import {CustomerSignupServiceImpl} from "@modules/user-service/services/customer/impl/CustomerSignupServiceImpl";
import {CustomerSignupController} from "@modules/user-service/controllers/customer/CustomerSignupController";
import {ServiceResponse} from "@utils/response/ServiceResponse";

jest.mock("@modules/user-service/services/customer/impl/CustomerSignupServiceImpl");
jest.mock("@config/db/PostgresManager");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    signup: jest.fn(),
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

describe("CustomerSignupControllerImpl", (): void => {
    let controller: CustomerSignupControllerImpl;

    beforeEach((): void => {
        jest.clearAllMocks();
        (CustomerSignupServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = CustomerSignupControllerImpl.getInstance() as CustomerSignupControllerImpl;
    });

    describe("Singleton enforcement", (): void => {
        it("should return the same instance", (): void => {
            const instance1: CustomerSignupController = CustomerSignupControllerImpl.getInstance();
            const instance2: CustomerSignupController = CustomerSignupControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): any => new (CustomerSignupControllerImpl as any)(mockService, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("createHandler", (): void => {
        it("should call service.create and handle success", async (): Promise<void> => {
            mockService.signup.mockResolvedValue({id: 1});
            await controller.signupHandler(mockReq, mockRes, mockNext);

            expect(mockService.signup).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({id: 1});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle paginated success response correctly", async (): Promise<void> => {
            const paginatedOutcome = {
                data: [{id: 1, name: "John Doe"}],
                pages: {total: 1, page: 1, pageSize: 10}
            };

            mockService.signup.mockResolvedValue(paginatedOutcome);

            const controllerAny = controller as any;

            controllerAny.handleSuccessResponse(mockRes, paginatedOutcome, true, HttpStatuses.HTTP_STATUS_OK);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(
                paginatedOutcome.data,
                paginatedOutcome.pages
            );
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });


        it("should handle errors and call next", async (): Promise<void> => {
            const error = new Error("Create Error");
            mockService.signup.mockRejectedValue(error);
            await controller.signupHandler(mockReq, mockRes, mockNext);

            expect(mockService.signup).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});
