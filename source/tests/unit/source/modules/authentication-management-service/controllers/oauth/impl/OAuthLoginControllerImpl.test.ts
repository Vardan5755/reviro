import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthenticationService
} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import {
    AuthConstants
} from "@modules/auth-service/controllers/io/AuthConstants";
import {
    OAuthLoginControllerImpl
} from "@modules/auth-service/controllers/oauth/impl/OAuthLoginControllerImpl";
import {
    OAuthLoginController
} from "@modules/auth-service/controllers/oauth/OAuthLoginController";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { NextFunction, Request, Response } from "express";

jest.mock("@utils/response/ServiceResponse", () => ({
    ServiceResponse: jest.fn().mockImplementation(() => ({
        setStatus: jest.fn().mockReturnThis(),
        setOutcome: jest.fn().mockReturnThis(),
        send: jest.fn()
    }))
}));

jest.mock("@modules/auth-service/controllers/io/AuthConfig", () => ({
    AuthConfig: {
        getInstance: jest.fn().mockReturnValue({
            authConfig: jest.fn().mockReturnValue(
                new Map([
                    [
                        "OAUTH",
                        new Map([
                            [
                                "USER_LOGIN",
                                {
                                    getStrategyName: jest.fn().mockReturnValue("mocked-strategy-name")
                                }
                            ]
                        ])
                    ]
                ])
            )
        })
    }
}));

describe("OAuthLoginControllerImpl", (): void =>
{
    let controller: OAuthLoginControllerImpl;
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;
    let res;

    beforeEach((): void =>
    {
        controller = OAuthLoginControllerImpl.getInstance() as OAuthLoginControllerImpl;
        mockRequest = {} as Partial<Request>;
        mockResponse = {
            cookie: jest.fn(),
            redirect: jest.fn(),
            send: jest.fn(),
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };

        res = {
            send: jest.fn(),
            status: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis()
        } as unknown as Response;

        mockNext = jest.fn();
    });

    describe("Singleton pattern", (): void =>
    {
        it("should throw InstantiationError if instantiated directly", (): void =>
        {
            expect((): OAuthLoginControllerImpl => new OAuthLoginControllerImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });

        it("should return the same instance when getInstance is called", (): void =>
        {
            const instance1: OAuthLoginController = OAuthLoginControllerImpl.getInstance();
            const instance2: OAuthLoginController = OAuthLoginControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("oauthLoginHandler", (): void =>
    {
        it("should return 400 if validation fails", async (): Promise<void> =>
        {
            jest.spyOn(LoginDataValidator, "validateOAuthLoginRequestBody").mockReturnValue({ error: { message: "Invalid Request" } } as any);

            const controllerWithMethod = controller as unknown as {
                handleFailResponse: jest.Mock;
            };
            jest.spyOn(controllerWithMethod, "handleFailResponse").mockImplementation((res, error, statusCode): void =>
            {
                res.status(statusCode).setOutcome(error).send();
            });

            const req = { error: { message: "Invalid request" } } as unknown as Request;
            controller.oauthLoginHandler(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.send).toHaveBeenCalled();
        });

        it("should retrieve strategy and call getStrategyName correctly", async (): Promise<void> =>
        {
            const validationResult = {
                error: null,
                value: { login_type: "USER_LOGIN" }
            };

            jest.spyOn(LoginDataValidator, "validateOAuthLoginRequestBody").mockReturnValue(validationResult);

            mockRequest = {
                query: { login_type: "USER_LOGIN" },
                originalUrl: "/callback"
            } as Partial<Request>;

            mockResponse = {
                status: jest.fn().mockReturnThis(),
                send: jest.fn(),
                json: jest.fn()
            } as Partial<Response>;

            const mockGetStrategyName = jest.fn().mockReturnValue("mocked-strategy-name");

            const mockGetLoginType = jest.fn().mockReturnValue({
                getStrategyName: mockGetStrategyName
            });

            const mockGetOAUTH = jest.fn().mockReturnValue({
                get: mockGetLoginType
            });

            const mockAuthConfig = jest.fn().mockReturnValue({
                get: mockGetOAUTH
            });

            jest.spyOn(AuthConfig, "getInstance").mockReturnValue({
                authConfig: mockAuthConfig
            } as any);

            controller.oauthLoginHandler(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockGetOAUTH).toHaveBeenCalledWith(AuthConstants.OAUTH);
            expect(mockGetLoginType).toHaveBeenCalledWith("USER_LOGIN");
            expect(mockGetStrategyName).toHaveBeenCalled();
            expect(mockGetStrategyName).toHaveReturnedWith("mocked-strategy-name");
        });
    });

    describe("oauthCallbackHandler", (): void =>
    {
        it("should generate JWT and redirect if user is authenticated", async (): Promise<void> =>
        {
            const user = {
                id: "123",
                login_type: "google",
                heroboard_id: "456-business-ave-new-york"
            };
            mockRequest.user = user;
            mockRequest.query = {
                state: JSON.stringify({
                    login_type: user.login_type,
                    heroboard_id: user.heroboard_id
                })
            };
            const jwt: string = AuthenticationService.generateJWT({ login_type: user.login_type }, {
                subject: user.id,
                expiresIn: "1d"
            });

            await controller.oauthCallbackHandler(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.cookie).toHaveBeenCalledWith(AuthConstants.ACCESS_TOKEN, `Bearer ${jwt}`, { maxAge: 3600000 });
            expect(mockResponse.redirect).toHaveBeenCalledWith(
                `${AuthConstants.USER_PROTECTED_ROUTE}?login_type=${user.login_type}&access_token=Bearer ${jwt}&heroboard_id=${user.heroboard_id}`
            );
        });

        it("should call next with error if JWT generation fails", async (): Promise<void> =>
        {
            mockRequest.user = { id: "123", login_type: "google" };
            jest.spyOn(AuthenticationService, "generateJWT").mockImplementationOnce((): never =>
            {
                throw new Error("JWT generation failed");
            });

            await controller.oauthCallbackHandler(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
        });
    });
});
