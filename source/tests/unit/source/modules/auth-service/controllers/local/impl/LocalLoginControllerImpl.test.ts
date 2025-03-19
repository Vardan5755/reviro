import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    AuthenticationService
} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import {
    AuthConstants
} from "@modules/auth-service/controllers/io/AuthConstants";
import {
    LocalLoginControllerImpl
} from "@modules/auth-service/controllers/local/impl/LocalLoginControllerImpl";
import {
    LocalLoginController
} from "@modules/auth-service/controllers/local/LocalLoginController";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import passport from "passport";

jest.mock("passport", () => ({
    authenticate: jest.fn()
}));

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator", () => ({
    LoginDataValidator: {
        validateLocalLoginRequestBody: jest.fn()
    }
}));

jest.mock("@modules/auth-service/controllers/io/AuthConfig");

jest.mock("@utils/response/ServiceResponse", () =>
{
    return {
        ServiceResponse: jest.fn().mockImplementation(() => ({
            setStatus: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis(),
            send: jest.fn()
        }))
    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("LocalLoginController", (): void =>
{
    let res: Partial<Response>;
    const controller: LocalLoginController = LocalLoginControllerImpl.getInstance();
    const loginHandler = controller.loginHandler;

    it("should throw an InstantiationError when instantiated directly", (): void =>
    {
        expect((): LocalLoginControllerImpl => new LocalLoginControllerImpl((): void =>
        {})).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance is called", (): void =>
    {
        const instance1: LocalLoginController = LocalLoginControllerImpl.getInstance();
        const instance2: LocalLoginController = LocalLoginControllerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    describe("OAuthLoginControllerImpl - handleFailResponse", (): void =>
    {
        let mockSetStatus: jest.Mock;
        let mockSetOutcome: jest.Mock;
        let mockSend: jest.Mock;

        beforeEach((): void =>
        {
            mockSetStatus = jest.fn().mockReturnThis();
            mockSetOutcome = jest.fn().mockReturnThis();
            mockSend = jest.fn();

            (ServiceResponse as jest.Mock).mockImplementation(() => ({
                setStatus: mockSetStatus,
                setOutcome: mockSetOutcome,
                send: mockSend
            }));

            res = {
                json: jest.fn()
            };

            jest.clearAllMocks();
        });

        it("should handle failure response correctly", (): void =>
        {
            const error = new ValidationError(
                ValidationError.INPUT,
                "Invalid input"
            );
            const status: number = HttpStatuses.HTTP_STATUS_BAD_REQUEST;

            const handleFailResponse: any = (controller as any).handleFailResponse.bind(
                controller
            );

            handleFailResponse(res as Response, error, status);

            expect(ServiceResponse).toHaveBeenCalledWith(res, false);
            expect(mockSetStatus).toHaveBeenCalledWith(status);
            expect(mockSetOutcome).toHaveBeenCalledWith(null, null, [error]);
            expect(mockSend).toHaveBeenCalled();
        });
    });

    describe("loginAuthHandler", (): void =>
    {
        let req: Partial<Request>;
        let res: Partial<Response>;
        let next: jest.Mock;

        beforeEach((): void =>
        {
            req = {
                body: { login_type: "email" }
            } as Partial<Request>;

            res = {
                json: jest.fn(),
                status: jest.fn().mockReturnThis(),
                cookie: jest.fn()
            };

            next = jest.fn();

            (LoginDataValidator.validateLocalLoginRequestBody as jest.Mock).mockReturnValue({
                error: null,
                value: { login_type: "email" }
            });

            const mockAuthConfig = {
                authConfig: jest.fn().mockReturnValue({
                    get: jest.fn()
                        .mockImplementationOnce(() => ({
                            get: jest.fn()
                                .mockImplementationOnce(() => ({
                                    getStrategyName: jest.fn().mockReturnValue("localStrategy")
                                }))
                        }))
                })
            };

            (AuthConfig.getInstance as jest.Mock).mockReturnValue(mockAuthConfig);

            (passport.authenticate as jest.Mock).mockReturnValue((req: any, res: any, next: any): void =>
            {
                next();
            });
        });

        it("should call passport.authenticate with correct strategy", async (): Promise<void> =>
        {
            const loginAuthHandler = controller.loginAuthHandler;

            await loginAuthHandler(req as Request, res as Response, next);

            expect(AuthConfig.getInstance().authConfig).toHaveBeenCalled();
            expect(AuthConfig.getInstance().authConfig().get).toHaveBeenCalledWith(AuthConstants.LOCAL);

            expect(passport.authenticate).toHaveBeenCalledWith("localStrategy", { session: false, failWithError: true });

            expect(next).toHaveBeenCalled();
        });

        it("should set the cookie and return the response correctly", async (): Promise<void> =>
        {
            const user = { login_type: "email", id: "user-id" };
            const jwt = "mock-jwt-token";
            const authJwtData = { user: { id: "user-id", login_type: "email" } };

            AuthenticationService.generateJWT = jest.fn().mockReturnValue(jwt);
            AuthenticationService.verifyJwt = jest.fn().mockResolvedValue(authJwtData);

            const mockSetStatus = jest.fn().mockReturnThis();
            const mockSetOutcome = jest.fn().mockReturnThis();
            const mockSend = jest.fn();

            (ServiceResponse as jest.Mock).mockImplementation(() => ({
                setStatus: mockSetStatus,
                setOutcome: mockSetOutcome,
                send: mockSend
            }));

            await loginHandler({ user } as unknown as Request, res as Response, next);

            expect(res.cookie).toHaveBeenCalledWith(
                AuthConstants.ACCESS_TOKEN,
                `${AuthConstants.BEARER_PREFIX}${jwt}`,
                { maxAge: 60 * 60 * 1000 }
            );

            expect(ServiceResponse).toHaveBeenCalledWith(res);
            expect(mockSetStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockSetOutcome).toHaveBeenCalledWith(authJwtData.user);
            expect(mockSend).toHaveBeenCalled();
        });
    });
});
