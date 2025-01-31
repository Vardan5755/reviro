import { OAuthLoginControllerImpl } from "@modules/auth-service/controllers/oauth/impl/OAuthLoginControllerImpl";
import { ValidationError } from "@errors/ValidationError";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import { AuthConfig } from "@modules/auth-service/controllers/io/AuthConfig";
import passport from "passport";
import { NextFunction, Request, Response } from "express";
import {
    AuthScopes
} from "@modules/auth-service/authorization/authorize/io/AuthenticationOptions";
import {
    OAuthLoginController
} from "@modules/auth-service/controllers/oauth/OAuthLoginController";
import {InstantiationError} from "@errors/InstantiationError";
import {ServiceResponse} from "@utils/response/ServiceResponse";
import { constants as HttpStatuses } from "node:http2";

jest.mock("passport", () => ({
    authenticate: jest.fn(),
}));

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator");
jest.mock("@modules/auth-service/controllers/io/AuthConfig");

jest.mock("@utils/response/ServiceResponse", () => ({
    ServiceResponse: jest.fn().mockImplementation(() => {
        return {
            setStatus: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis(),
            send: jest.fn(),
        };
    }),
}));
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

describe("OAuthLoginControllerImpl", ():void => {
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach(():void => {
        req = {
            query: {
                state: JSON.stringify({ login_type: "google", heroboard_id: "123" }),
            },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        next = jest.fn();

    });

    it("should throw an InstantiationError when instantiated directly", ():void => {
        expect(():OAuthLoginControllerImpl => new OAuthLoginControllerImpl(():void => {})).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance is called", ():void => {
        const instance1:OAuthLoginController = OAuthLoginControllerImpl.getInstance();
        const instance2:OAuthLoginController = OAuthLoginControllerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    describe("OAuthLoginControllerImpl - handleFailResponse", (): void => {
        let mockSetStatus: jest.Mock;
        let mockSetOutcome: jest.Mock;
        let mockSend: jest.Mock;

        beforeEach((): void => {
            mockSetStatus = jest.fn().mockReturnThis();
            mockSetOutcome = jest.fn().mockReturnThis();
            mockSend = jest.fn();

            (ServiceResponse as jest.Mock).mockImplementation(() => ({
                setStatus: mockSetStatus,
                setOutcome: mockSetOutcome,
                send: mockSend,
            }));

            res = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn(),
            };

            jest.clearAllMocks();
        });

        it("should handle failure response correctly", (): void => {
            const error = new ValidationError(
                ValidationError.INPUT,
                "Invalid input"
            );
            const status:number = HttpStatuses.HTTP_STATUS_BAD_REQUEST;

            const controller:OAuthLoginController = OAuthLoginControllerImpl.getInstance();
            const handleFailResponse:any = (controller as any).handleFailResponse.bind(
                controller
            );

            handleFailResponse(res as Response, error, status);

            expect(ServiceResponse).toHaveBeenCalledWith(res, false);
            expect(mockSetStatus).toHaveBeenCalledWith(status);
            expect(mockSetOutcome).toHaveBeenCalledWith(error);
            expect(mockSend).toHaveBeenCalled();
        });
    });

    it("should call passport.authenticate with correct arguments on success", ():void => {
        const mockValidationResult = { value: { login_type: "google", heroboard_id: "123" } };
        (LoginDataValidator.validateLoginRequestBody as jest.Mock).mockReturnValue(mockValidationResult);

        const mockAuthConfig = {
            get: jest.fn().mockReturnValue({
                getStrategyName: jest.fn().mockReturnValue("google"),
            }),
        };
        (AuthConfig.getInstance as jest.Mock).mockReturnValue({
            authConfig: jest.fn().mockReturnValue({
                get: jest.fn().mockReturnValue(mockAuthConfig),
            }),
        });

        const controller:OAuthLoginController = OAuthLoginControllerImpl.getInstance();
        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(LoginDataValidator.validateLoginRequestBody).toHaveBeenCalledWith({ login_type: "google", heroboard_id: "123" });
        expect(passport.authenticate).toHaveBeenCalledWith("google", {
            scope: [AuthScopes.GOOGLE],
            session: false,
            failureRedirect: `${process.env.FRONTEND_HOST}/login`,
            state: JSON.stringify({ login_type: "google", heroboard_id: "123" }),
        });
        expect(passport.authenticate).toHaveBeenCalledTimes(1);
    });

    it("should handle validation error correctly", ():void => {
        const mockValidationError = new ValidationError(ValidationError.INPUT, "Invalid input");
        (LoginDataValidator.validateLoginRequestBody as jest.Mock).mockReturnValue({
            error: mockValidationError,
        });

        const controller:OAuthLoginController = OAuthLoginControllerImpl.getInstance();

        controller["handleFailResponse"] = jest.fn();

        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(LoginDataValidator.validateLoginRequestBody).toHaveBeenCalled();
        expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
            res,
            mockValidationError,
            400
        );
    });

    it("should call next with error on unexpected exception", ():void => {
        const error = new Error("Unexpected error");
        (LoginDataValidator.validateLoginRequestBody as jest.Mock).mockImplementation(():never => {
            throw error;
        });

        const controller:OAuthLoginController = OAuthLoginControllerImpl.getInstance();
        controller.oauthLoginCallbackHandler(req as Request, res as Response, next);

        expect(next).toHaveBeenCalledWith(error);
    });
});
