import { AuthControllerImpl } from "@modules/auth-service/controllers/auth/impl/AuthControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { AuthController } from "@modules/auth-service/controllers/auth/AuthController";
import {ILocation} from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {LoginTypes} from "@common/io/LoginTypes";
import {HttpError} from "@errors/HttpError";
import { constants as HttpStatuses } from "node:http2";
import {
    LoginDataValidator
} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import {JWT} from "@modules/auth-service/authorization/verify/jwt/JWT";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {PasswordUtils} from "@utils/password/PasswordUtils";
import {PasswordValidator} from "@modules/auth-service/controllers/validator/PasswordValidator";
import {ValidationError} from "@errors/ValidationError";
import {SendGridTemplates} from "@config/messaging/email/io/ISendGridTemplates";
import {Actions} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {Constants} from "@common/io/Constants";
import {RabbitManager} from "@config/rabbit/RabbitManager";
import {ValidationResult} from "joi";

const logger: pino.Logger = createLogger(module);

jest.mock("passport", () => ({
    authenticate: jest.fn(),
}));

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator", () => ({
    LoginDataValidator: {
        validateLoginRequestBody: jest.fn(),
    }
}));

jest.mock("@config/rabbit/RabbitManager", () => ({
    RabbitManager: {
        getInstance: jest.fn().mockReturnValue({
            publish: jest.fn(),
        }),
    }
}));

jest.mock("@modules/auth-service/authorization/verify/jwt/JWT", () => ({
    JWT: {
        generateJWT: jest.fn(),
    }
}));


jest.mock("@modules/auth-service/controllers/validator/PasswordValidator", () => ({
    PasswordValidator: {
        validateCreatePasswordRequestBody: jest.fn(),
        validateForgotPasswordRequestBody: jest.fn(),
    },
}));

jest.mock("@utils/password/PasswordUtils", () => ({
    PasswordUtils: {
        generatePassword: jest.fn(),
    },
}));

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            update: jest.fn(),
        }),
    },
}));

jest.mock("@modules/auth-service/controllers/io/AuthConfig");

jest.mock('@utils/response/ServiceResponse', () => {
    return {
        ServiceResponse: jest.fn().mockImplementation(() => ({
            setStatus: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis(),
            send: jest.fn(),
        })),
    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

jest.mock("@modules/location-service/services/location/impl/LocationServiceImpl", () => ({
    LocationServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchById: jest.fn(),
        }),
    }
}));

describe("LocalLoginController", (): void => {
    it("should throw an InstantiationError when instantiated directly", (): void => {
        expect((): AuthControllerImpl => new AuthControllerImpl((): void => {})).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance is called", (): void => {
        const instance1: AuthController = AuthControllerImpl.getInstance();
        const instance2: AuthController = AuthControllerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    describe("afterLoginHandler", ():void => {
        it("should redirect to Google Reviews URL if location is found", async ():Promise<void> => {
            const mockLocation: ILocation = { place_id: "testPlaceId" } as ILocation;
            const fetchByIdMock = LocationServiceImpl.getInstance().fetchById as jest.Mock;
            fetchByIdMock.mockResolvedValue(mockLocation);

            const mockValidation = {
                error: null,
                value: {
                    login_type: LoginTypes.REVIEWER_LOGIN,
                    access_token: "testToken",
                    heroboard_id: "testId",
                }
            };

            const validateLoginRequestBodyMock = LoginDataValidator.validateLoginRequestBody as jest.Mock;
            validateLoginRequestBodyMock.mockReturnValue(mockValidation);

            const req = { query: { login_type: LoginTypes.REVIEWER_LOGIN, heroboard_id: "testId", access_token: "testToken" } };
            const res = { redirect: jest.fn() };

            const next = jest.fn();
            const controller:AuthController = AuthControllerImpl.getInstance();

            await controller.afterLoginHandler(req as any, res as any, next);

            expect(res.redirect).toHaveBeenCalled();
        });

        it("should return 404 if location is not found", async ():Promise<void> => {
            const fetchByIdMock = LocationServiceImpl.getInstance().fetchById as jest.Mock;
            fetchByIdMock.mockResolvedValue(null);

            const mockValidation = {
                error: null,
                value: {
                    login_type: LoginTypes.REVIEWER_LOGIN,
                    access_token: "testToken",
                    heroboard_id: "testId",
                }
            };

            (LoginDataValidator.validateLoginRequestBody as jest.Mock).mockReturnValue(mockValidation);

            const req = { query: { login_type: LoginTypes.REVIEWER_LOGIN, heroboard_id: "testId", access_token: "testToken" } };
            const res = {
                redirect: jest.fn(),
                status: jest.fn().mockReturnThis(),
                send: jest.fn()
            };

            const controller:AuthController = AuthControllerImpl.getInstance();

            controller["handleFailResponse"] = jest.fn();

            await controller.afterLoginHandler(req as any, res as any, jest.fn());

            expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
                res,
                new HttpError(HttpError.NOT_FOUND, "Location not found"),
                HttpStatuses.HTTP_STATUS_NOT_FOUND
            );
        });
    });

    describe("createHandler", ():void => {
        it("should call next with a validation error if password validation fails", async ():Promise<void> => {
            const mockValidationError = {
                error: { message: "Invalid password" },
                value: { password: "" },
            };

            (PasswordValidator.validateCreatePasswordRequestBody as jest.Mock).mockReturnValue(mockValidationError);

            const req = { body: { password: "" }, service_data: { verified_user: { id: "testId" } } };
            const res = {};
            const next = jest.fn();

            const controller: AuthController = AuthControllerImpl.getInstance();

            await controller.createHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalledWith(new ValidationError(ValidationError.INPUT, "Invalid password"));
        });

        it("should call next with an error if password generation or customer update fails", async ():Promise<void> => {
            const mockValidation = { error: null, value: { password: "password123" } };
            const mockError = new Error("Password generation failed");

            (PasswordValidator.validateCreatePasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);
            (PasswordUtils.generatePassword as jest.Mock).mockRejectedValue(mockError);
            (CustomerServiceImpl.getInstance().update as jest.Mock).mockRejectedValue(mockError);

            const req = { body: { password: "password123" }, service_data: { verified_user: { id: "testId" } } };
            const res = {};
            const next = jest.fn();

            const controller: AuthController = AuthControllerImpl.getInstance();

            await controller.createHandler(req as any, res as any, next);

            expect(logger.error).toHaveBeenCalledWith(`Failed to create password with error: ${mockError.message}`);

            expect(next).toHaveBeenCalledWith(mockError);
        });

        it("should return a success response if password creation and customer update are successful", async ():Promise<void> => {
            const mockValidation = { error: null, value: { password: "password123" } };
            const mockHashedPassword = "hashedPassword123";

            (PasswordValidator.validateCreatePasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);
            (PasswordUtils.generatePassword as jest.Mock).mockResolvedValue({ hashedPassword: mockHashedPassword });
            (CustomerServiceImpl.getInstance().update as jest.Mock).mockResolvedValue(true);

            const req = { body: { password: "password123" }, service_data: { verified_user: { id: "testId" } } };
            const res = {
                status: jest.fn().mockReturnThis(),
                send: jest.fn(),
            };
            const next = jest.fn();

            const controller: AuthController = AuthControllerImpl.getInstance();

            controller["handleSuccessResponse"] = jest.fn();

            await controller.createHandler(req as any, res as any, next);

            expect(controller["handleSuccessResponse"]).toHaveBeenCalledWith(res, req.service_data.verified_user, false, HttpStatuses.HTTP_STATUS_CREATED);
        });
    });

    describe("refreshJwtTokenHandler", ():void => {
        it("should log error and handle fail response when an error occurs", async ():Promise<void> => {
            const mockError = new Error("Test error");

            const controller: AuthController = AuthControllerImpl.getInstance();
            controller["handleFailResponse"] = jest.fn();

            const req = { service_data: { verified_user: {} } };
            const res = {
                status: jest.fn().mockReturnThis(),
                send: jest.fn(),
            };

            const next = jest.fn();

            jest.spyOn(JWT, "generateJWT").mockImplementationOnce(():never => { throw mockError; });

            await controller.refreshJwtTokenHandler(req as any, res as any, next);

            expect(logger.error).toHaveBeenCalledWith(`Error refreshing JWT token: ${mockError.message}`);

            expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
                res,
                new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"),
                HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
            );
        });

    })

    describe("forgotHandler", ():void => {
        it("should call next with a ValidationError if validation fails", async ():Promise<void> => {
            const mockValidation = {
                error: {
                    message: "Invalid email",
                    name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        return '';
                    },
                    _original: undefined,
                },
                value: { email: "" },
            };

            (PasswordValidator.validateForgotPasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);

            const req = {
                body: { email: "" },
                service_data: {
                    verified_user: {
                        id: "user123",
                        login_type: "USER",
                        password: "password"
                    }
                }
            };
            const res = {};
            const next = jest.fn();

            const controller:AuthController = AuthControllerImpl.getInstance();

            await controller.forgotHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalledWith(new ValidationError(ValidationError.INPUT, "Invalid email"));
        });

        it("should generate a JWT and publish a message if validation passes", async ():Promise<void> => {
            const mockValidation: ValidationResult = {
                error: null,
                value: { email: "user@example.com" }
            };

            (PasswordValidator.validateForgotPasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);
            (JWT.generateJWT as jest.Mock).mockReturnValue("fakeJWT");

            const mockPublish = jest.fn();
            (RabbitManager.getInstance().publish as jest.Mock).mockImplementation(mockPublish);

            const req = { body: { email: "user@example.com" }, service_data: { verified_user: { id: "user123", login_type: "USER", password: "password" } } };
            const res = {};
            const next = jest.fn();

            const controller:AuthController = AuthControllerImpl.getInstance();

            await controller.forgotHandler(req as any, res as any, next);

            expect(JWT.generateJWT).toHaveBeenCalledWith(
                { login_type: "USER" },
                { subject: "user123", expiresIn: Constants.DEFAULT_JWT_EXPIRATION },
                "password"
            );

            expect(mockPublish).toHaveBeenCalledWith(
                {
                    from: process.env.FROM_MAIL,
                    to: "user@example.com",
                    subject: SendGridTemplates[Actions.FORGOT_PASSWORD].subject,
                    data: {
                        action: Actions.FORGOT_PASSWORD,
                        customer_id: "user123",
                        access_token: "fakeJWT"
                    }
                },
                "system-changes",
                "notification"
            );
        });
    });
});
