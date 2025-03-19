import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    AuthScopes
} from "@modules/auth-service/authorization/authorize/io/AuthenticationOptions";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import {
    OAuthLoginControllerImpl
} from "@modules/auth-service/controllers/oauth/impl/OAuthLoginControllerImpl";
import {
    OAuthLoginController
} from "@modules/auth-service/controllers/oauth/OAuthLoginController";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import passport from "passport";

jest.mock("passport", () => ({
    authenticate: jest.fn()
}));
jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/auth-service/controllers/io/AuthConfig");
jest.mock("@utils/response/ServiceResponse", () => ({
    ServiceResponse: jest.fn().mockImplementation(() =>
    {
        return {
            setStatus: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis(),
            send: jest.fn()
        };
    })
}));
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("OAuthLoginControllerImpl", (): void =>
{
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;
    const mockValidationError = new ValidationError(ValidationError.INPUT, "Invalid input");
    const controller: OAuthLoginController = OAuthLoginControllerImpl.getInstance();

    beforeEach((): void =>
    {
        req = {
            query: {
                state: JSON.stringify({ login_type: "google", heroboard_id: "123" })
            }
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
    });

    it("should throw an InstantiationError when instantiated directly", (): void =>
    {
        expect((): OAuthLoginControllerImpl => new OAuthLoginControllerImpl((): void =>
        {})).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance is called", (): void =>
    {
        const instance1: OAuthLoginController = OAuthLoginControllerImpl.getInstance();
        const instance2: OAuthLoginController = OAuthLoginControllerImpl.getInstance();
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
                status: jest.fn().mockReturnThis(),
                json: jest.fn()
            };

            jest.clearAllMocks();
        });

        it("should handle failure response correctly", (): void =>
        {
            const status: number = HttpStatuses.HTTP_STATUS_BAD_REQUEST;

            const handleFailResponse: any = (controller as any).handleFailResponse.bind(
                controller
            );

            handleFailResponse(res as Response, mockValidationError, status);

            expect(ServiceResponse).toHaveBeenCalledWith(res, false);
            expect(mockSetStatus).toHaveBeenCalledWith(status);
            expect(mockSetOutcome).toHaveBeenCalledWith(mockValidationError);
            expect(mockSend).toHaveBeenCalled();
        });
    });

    it("should call passport.authenticate with correct arguments on success", (): void =>
    {
        const mockValidationResult = { value: { login_type: "google", heroboard_id: "123" } };
        (LoginDataValidator.validateOAuthLoginRequestBody as jest.Mock).mockReturnValue(mockValidationResult);

        const mockAuthConfig = {
            get: jest.fn().mockReturnValue({
                getStrategyName: jest.fn().mockReturnValue("google")
            })
        };
        (AuthConfig.getInstance as jest.Mock).mockReturnValue({
            authConfig: jest.fn().mockReturnValue({
                get: jest.fn().mockReturnValue(mockAuthConfig)
            })
        });

        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(LoginDataValidator.validateOAuthLoginRequestBody).toHaveBeenCalledWith({ login_type: "google", heroboard_id: "123" });
        expect(passport.authenticate).toHaveBeenCalledWith("google", {
            scope: [AuthScopes.GOOGLE],
            session: false,
            failureRedirect: `${process.env.FRONTEND_HOST}/login`,
            state: JSON.stringify({ login_type: "google", heroboard_id: "123" })
        });
        expect(passport.authenticate).toHaveBeenCalledTimes(1);
    });

    it("should handle validation error correctly", (): void =>
    {
        (LoginDataValidator.validateOAuthLoginRequestBody as jest.Mock).mockReturnValue({
            error: mockValidationError
        });

        controller["handleFailResponse"] = jest.fn();

        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(LoginDataValidator.validateOAuthLoginRequestBody).toHaveBeenCalled();
        expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
            res,
            mockValidationError,
            400
        );
    });

    it("should call next with error on unexpected exception", (): void =>
    {
        const error = new Error("Unexpected error");
        (LoginDataValidator.validateOAuthLoginRequestBody as jest.Mock).mockImplementation((): never =>
        {
            throw error;
        });

        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(next).toHaveBeenCalledWith(error);
    });
});
