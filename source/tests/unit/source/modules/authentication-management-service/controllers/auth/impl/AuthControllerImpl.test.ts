import { InstantiationError } from "@errors/InstantiationError";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { AuthController } from "@modules/auth-service/controllers/auth/AuthController";
import { AuthControllerImpl } from "@modules/auth-service/controllers/auth/impl/AuthControllerImpl";
import { CustomRequest } from "@utils/http/CustomRequest";
import { Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { LoginTypes } from "@common/io/enum/LoginTypes";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn(() => ({ error: jest.fn() }))
}));

jest.mock("@modules/auth-service/authorization/verify/jwt/AuthenticationService", () => ({
    AuthenticationService: {
        generateJWT: jest.fn().mockReturnValue("new.jwt.token")
    }
}));

jest.mock("@utils/response/ServiceResponse", () => ({
    ServiceResponse: jest.fn().mockImplementation(() => ({
        setStatus: jest.fn().mockReturnThis(),
        setOutcome: jest.fn().mockReturnThis(),
        send: jest.fn()
    }))
}));

jest.mock("@errors/HttpError", () => ({
    HttpError: jest.fn().mockImplementation((statusCode: number, message: string) =>
    {
        const error: any = new Error(message);
        error.statusCode = statusCode;

        return error;
    })
}));

jest.mock("@modules/auth-service/controllers/auth/impl/AuthControllerImpl", () => ({
    ...jest.requireActual("@modules/auth-service/controllers/auth/impl/AuthControllerImpl")
}));

const setupMockResAndHandleFailResponse = (mockError: Error, statusCode: number) =>
{
    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn().mockReturnThis();
    const redirectMock = jest.fn();

    const mockRes = {
        status: statusMock,
        json: jsonMock,
        redirect: redirectMock
    } as Partial<Response>;

    jest.spyOn(mockRes, "redirect").mockImplementationOnce((): never =>
    {
        throw mockError;
    });

    jest.spyOn(AuthControllerImpl.prototype as any, "handleFailResponse").mockImplementationOnce(
        (res: Response, error: Error, statusCode: number): void =>
        {
            res.status(statusCode).json({ error: error.message });
        }
    );

    return { mockRes, statusMock, jsonMock, redirectMock };
};

describe("AuthControllerImpl", (): void =>
{
    let authController: AuthControllerImpl;
    let mockRes: Partial<Response>;
    let mockNext: jest.Mock;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        authController = AuthControllerImpl.getInstance() as AuthControllerImpl;

        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            redirect: jest.fn()
        };
        mockNext = jest.fn();
    });

    describe("fetchProfileHandler", (): void =>
    {
        it("should return 404 if verified_user is not found", async (): Promise<void> =>
        {
            const req = { service_data: {} } as CustomRequest;

            await authController.fetchProfileHandler(req, mockRes as Response, mockNext);

            const errorArgument = mockNext.mock.calls[0][0];
            expect(errorArgument).toBeInstanceOf(Error);
            expect(errorArgument).toHaveProperty("message", "User not found in request object");
        });

        it("should call handleSuccessResponse if verified_user is found", async (): Promise<void> =>
        {
            const req = {
                service_data: {
                    verified_user: {
                        id: "123",
                        name: "Test User"
                    }
                }
            } as unknown as CustomRequest;

            const handleSuccessResponseMock = jest.spyOn(authController, "handleSuccessResponse").mockImplementation((res, data: {}): void =>
            {
                res.json(data);
            });

            await authController.fetchProfileHandler(req, mockRes as Response, mockNext);

            expect(handleSuccessResponseMock).toHaveBeenCalledWith(mockRes, {
                id: "123",
                name: "Test User"
            });
            expect(mockRes.json).toHaveBeenCalledWith({
                id: "123",
                name: "Test User"
            });

            handleSuccessResponseMock.mockRestore();
        });
    });

    describe("afterLoginHandler", (): void =>
    {
        it("should redirect to the back URL", async (): Promise<void> =>
        {
            const req = {
                query: {
                    login_type: LoginTypes.USER_LOGIN,
                    heroboard_id: "123",
                    access_token: "test-token"
                }
            } as unknown as CustomRequest;

            await authController.afterLoginHandler(req, mockRes as Response);
            expect(mockRes.redirect).toHaveBeenCalledWith(
                `${process.env.FRONTEND_HOST}/auth-google?access_token=test-token`
            );
        });

        it("should handle error if redirection fails", async (): Promise<void> =>
        {
            const req = {} as CustomRequest;
            const mockError = new Error("Internal server error");

            const {
                mockRes,
                statusMock,
                jsonMock
            } = setupMockResAndHandleFailResponse(mockError, HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);

            await authController.afterLoginHandler(req, mockRes as Response);

            expect(statusMock).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
            expect(jsonMock).toHaveBeenCalledWith({ error: "Internal server error" });
        });
    });

    describe("refreshJwtTokenHandler", (): void =>
    {
        it("should return a new JWT token", async (): Promise<void> =>
        {
            const req = {
                service_data: {
                    verified_user: {
                        id: "123",
                        login_type: "user"
                    }
                }
            } as CustomRequest;
            const mockJwt = "new.jwt.token";

            const jsonMock = jest.fn();
            const mockRes = { json: jsonMock } as unknown as Response;

            jest.spyOn(AuthenticationService, "generateJWT").mockReturnValue(mockJwt);
            jest.spyOn(authController, "handleSuccessResponse").mockImplementation((res, data: {}): void =>
            {
                res.json(data);
            });

            await authController.refreshJwtTokenHandler(req, mockRes, mockNext);

            const payload = (AuthenticationService.generateJWT as jest.Mock).mock.calls[0][0];
            expect(payload.login_type).toBe("user");
            expect(jsonMock).toHaveBeenCalledWith({ access_token: `Bearer ${mockJwt}` });
        });

        it("should handle error if JWT generation fails", async (): Promise<void> =>
        {
            const req = {} as CustomRequest;
            const mockError = new Error("JWT generation failed");

            const {
                mockRes,
                statusMock,
                jsonMock
            } = setupMockResAndHandleFailResponse(mockError, HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);

            await authController.afterLoginHandler(req, mockRes as Response);

            expect(statusMock).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
            expect(jsonMock).toHaveBeenCalledWith({ error: "Internal server error" });
        });
    });

    describe("singleton pattern", (): void =>
    {
        it("should return the same instance for multiple calls to getInstance", (): void =>
        {
            const instance1: AuthController = AuthControllerImpl.getInstance();
            const instance2: AuthController = AuthControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw error if instantiated directly", (): void =>
        {
            expect((): AuthControllerImpl => new AuthControllerImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });
});
