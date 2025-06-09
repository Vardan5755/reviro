import {Constants} from '@common/io/Constants';
import {LoginTypes} from '@common/io/enum/LoginTypes';
import {SendGridTemplates} from '@config/messaging/email/io/ISendGridTemplates';
import {RabbitManager} from '@config/rabbit/RabbitManager';
import {HttpError} from '@errors/HttpError';
import {InstantiationError} from '@errors/InstantiationError';
import {UserError} from '@errors/UserError';
import {ValidationError} from '@errors/ValidationError';
import {AuthenticationService} from '@modules/auth-service/authorization/verify/jwt/AuthenticationService';
import {AuthController} from '@modules/auth-service/controllers/auth/AuthController';
import {AuthControllerImpl} from '@modules/auth-service/controllers/auth/impl/AuthControllerImpl';
import {LoginDataValidator} from '@modules/auth-service/controllers/validator/LoginDataValidator';
import {PasswordValidator} from '@modules/auth-service/controllers/validator/PasswordValidator';
import {ILocation} from '@modules/location-service/services/io/ILocation';
import {LocationServiceImpl} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {Actions} from '@modules/notification-service/messaging/rabbit/io/Actions';
import {CustomerServiceImpl} from '@modules/user-service/services/customer/impl/CustomerServiceImpl';
import {UserServiceImpl} from '@modules/user-service/services/user/impl/UserServiceImpl';
import {createLogger} from '@utils/logger/Log';
import {PasswordUtils} from '@utils/password/PasswordUtils';
import {ValidationResult} from 'joi';
import {constants as HttpStatuses} from 'node:http2';
import pino from 'pino';
import {ServiceResponse} from "@utils/response/ServiceResponse";

const logger: pino.Logger = createLogger(module);

jest.mock("passport", () => ({
    authenticate: jest.fn()
}));

jest.mock("@modules/auth-service/controllers/validator/LoginDataValidator", () => ({
    LoginDataValidator: {
        validateLocalLoginRequestBody: jest.fn(),
        validateAfterLoginRequestBody: jest.fn()
    }
}));
jest.mock("@utils/cache/RedisCacheUtils", () => {
    return {
        RedisCacheUtils: {
            getInstance: jest.fn().mockReturnValue({
                get: jest.fn(),
                put: jest.fn(),
                hashCacheKey: jest.fn(),
                serializeCacheKeyOptions: jest.fn()
            })
        }
    };
});

jest.mock("@config/rabbit/RabbitManager", () => ({
    RabbitManager: {
        getInstance: jest.fn().mockReturnValue({
            publish: jest.fn()
        })
    }
}));

jest.mock("@modules/auth-service/authorization/verify/jwt/AuthenticationService", () => ({
    AuthenticationService: {
        generateJWT: jest.fn(),
        verifyJwt: jest.fn()
    }
}));

jest.mock("@utils/password/PasswordUtils", () => ({
    PasswordUtils: {
        generatePassword: jest.fn()
    }
}));

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            update: jest.fn(),
            fetchByEmail: jest.fn()
        })
    }
}));

jest.mock("@modules/auth-service/controllers/io/AuthConfig");

jest.mock("@utils/response/ServiceResponse", () => {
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

jest.mock("@modules/location-service/services/location/impl/LocationServiceImpl", () => ({
    LocationServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchById: jest.fn()
        })
    }
}));

jest.mock("@config/db/models/User", () => {
    const user = {
        user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        is_editable: true,
        last_name: "Doe",
        is_active: true,
        password: "12334",
        email: "john.doe@example.com",
        google_id: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...user
            })
        }),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...user
            })
        })
    };
});

describe("AuthControllerImpl", (): void => {
    const next = jest.fn();
    const controller: AuthController = AuthControllerImpl.getInstance();
    const res = {
        redirect: jest.fn(),
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
    };
    it("should throw an InstantiationError when instantiated directly", (): void => {
        expect((): AuthControllerImpl => new AuthControllerImpl((): void => {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance is called", (): void => {
        const instance1: AuthController = AuthControllerImpl.getInstance();
        const instance2: AuthController = AuthControllerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should handle fail response correctly", (): void => {
        const resMock = {} as any;
        const error = new HttpError(HttpError.NOT_FOUND, "Not Found");

        controller["handleFailResponse"](resMock, error, HttpStatuses.HTTP_STATUS_NOT_FOUND);

        const mockInstance: any = (ServiceResponse as jest.Mock).mock.results[0].value;

        expect(ServiceResponse).toHaveBeenCalledWith(resMock, false);
        expect(mockInstance.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_NOT_FOUND);
        expect(mockInstance.setOutcome).toHaveBeenCalledWith(error);
        expect(mockInstance.send).toHaveBeenCalled();
    });

    describe("afterLoginHandler", (): void => {
        const fetchByIdMock = LocationServiceImpl.getInstance().fetchById as jest.Mock;
        const mockValidation = {
            error: null,
            value: {
                login_type: LoginTypes.REVIEWER_LOGIN,
                access_token: "testToken",
                heroboard_id: "testId"
            }
        };
        const req = {
            query: {
                login_type: LoginTypes.REVIEWER_LOGIN,
                email: "asd@gmail.com",
                heroboard_id: "testId",
                access_token: "testToken"
            }
        };

        it("should redirect to Google Reviews URL if location is found", async (): Promise<void> => {
            const mockLocation: ILocation = {place_id: "testPlaceId"} as ILocation;
            fetchByIdMock.mockResolvedValue(mockLocation);

            const validateLocalLoginRequestBodyMock = LoginDataValidator.validateAfterLoginRequestBody as jest.Mock;
            validateLocalLoginRequestBodyMock.mockReturnValue(mockValidation);

            await controller.afterLoginHandler(req as any, res as any, next);

            expect(res.redirect).toHaveBeenCalled();
        });

        it("should return 400 if validation fails", async (): Promise<void> => {
            const mockError = {
                error: {message: "Invalid login type"},
                value: {}
            };

            (LoginDataValidator.validateAfterLoginRequestBody as jest.Mock).mockReturnValue(mockError);

            controller["handleFailResponse"] = jest.fn();

            await controller.afterLoginHandler(req as any, res as any, jest.fn());

            expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
                res,
                new HttpError(HttpError.NOT_AUTHORIZED, "Invalid login type"),
                HttpStatuses.HTTP_STATUS_BAD_REQUEST
            );
        });


        it("should return 404 if location is not found", async (): Promise<void> => {
            fetchByIdMock.mockResolvedValue(null);

            (LoginDataValidator.validateAfterLoginRequestBody as jest.Mock).mockReturnValue(mockValidation);

            controller["handleFailResponse"] = jest.fn();

            await controller.afterLoginHandler(req as any, res as any, jest.fn());

            expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
                res,
                new HttpError(HttpError.NOT_FOUND, "Location not found"),
                HttpStatuses.HTTP_STATUS_NOT_FOUND
            );
        });
    });

    describe("forgotHandler", (): void => {
        const req = {
            body: {email: ""},
            service_data: {
                verified_user: {
                    id: "user123",
                    login_type: "USER",
                    is_active: true,
                    password: "password"
                }
            }
        };

        it("should call next with a ValidationError if validation fails", async (): Promise<void> => {
            const mockValidation = {
                error: {
                    message: "Invalid email",
                    name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        return "";
                    },
                    _original: undefined
                },
                value: {email: "asd@gmail.com"}
            };

            jest.spyOn(PasswordValidator, "validateForgotPasswordRequestBody")
                .mockReturnValue(mockValidation as unknown as ValidationResult);

            await controller.forgotHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalledWith(new ValidationError(ValidationError.INPUT, "Invalid email"));
        });

        it("should generate a JWT and publish a message if validation passes", async (): Promise<void> => {
            const mockValidation: ValidationResult = {
                error: null,
                value: {email: "user@example.com", is_active: true}
            };

            (PasswordValidator.validateForgotPasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);
            (AuthenticationService.generateJWT as jest.Mock).mockReturnValue("fakeJWT");

            const mockPublish = jest.fn();
            (RabbitManager.getInstance().publish as jest.Mock).mockImplementation(mockPublish);

            await controller.forgotHandler(req as any, res as any, next);

            expect(AuthenticationService.generateJWT).toHaveBeenCalledWith(
                {login_type: "USER_LOGIN"},
                {subject: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", expiresIn: Constants.DEFAULT_JWT_EXPIRATION},
                "12334"
            );

            expect(mockPublish).toHaveBeenCalledWith(
                {
                    from: process.env.FROM_MAIL,
                    to: "user@example.com",
                    subject: SendGridTemplates[Actions.FORGOT_PASSWORD].subject,
                    data: {
                        action: Actions.FORGOT_PASSWORD,
                        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        access_token: "fakeJWT"
                    }
                },
                "system-changes",
                "notification"
            );
        });

        it("should throw a UserError if the user is not found", async (): Promise<void> => {
            const mockValidation: ValidationResult = {
                error: null,
                value: {email: "user@example.com"}
            };

            (PasswordValidator.validateForgotPasswordRequestBody as jest.Mock).mockReturnValue(mockValidation);

            UserServiceImpl.prototype.fetchByEmail = jest.fn().mockResolvedValue(null);
            await controller.forgotHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalledWith(new UserError(UserError.USER_NOT_FOUND, `User with email: ${mockValidation.value.email} does not exist`));
        });
    });

    describe("createHandler", (): void => {
        const req = {
            body: {password: "password123"},
            headers: {},
            service_data: {
                verified_user: {
                    id: "user-123",
                    is_self_onboarded: true,
                    login_type: "normal"
                }
            }
        } as any;

        it("should call next with a validation error if password validation fails", async (): Promise<void> => {
            const mockValidationError = {
                error: {message: "Invalid password"},
                value: {password: ""}
            };

            jest.spyOn(PasswordValidator, "validateForgotPasswordRequestBody")
                .mockReturnValue(mockValidationError as unknown as ValidationResult);

            await controller.createHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalledWith(new ValidationError(ValidationError.INPUT, "Password must contain at least one uppercase letter."));
        });

        it("should call next with an error if password generation or customer update fails", async (): Promise<void> => {
            const mockValidation = {error: null, value: {password: "Password123!"}};
            const mockError = new Error("Password generation failed");


            jest.spyOn(PasswordValidator, "validateCreatePasswordRequestBody")
                .mockReturnValue(mockValidation as unknown as ValidationResult);

            (PasswordUtils.generatePassword as jest.Mock).mockRejectedValue(mockError);
            (CustomerServiceImpl.getInstance().update as jest.Mock).mockRejectedValue(mockError);

            await controller.createHandler(req as any, res as any, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if customer update fails", async (): Promise<void> => {
            const mockValidation = {error: null, value: {password: "Password123!"}};
            const mockError = new Error("Customer update failed");

            jest.spyOn(PasswordValidator, "validateCreatePasswordRequestBody")
                .mockReturnValue(mockValidation as unknown as ValidationResult);

            req.service_data = {
                verified_user: {
                    id: "some-id",
                    login_type: LoginTypes.CUSTOMER_LOGIN,
                    is_self_onboarded: true
                }
            };

            (CustomerServiceImpl.getInstance().update as jest.Mock).mockRejectedValue(mockError);

            await controller.createHandler(req as any, res as any, next);

            expect(logger.error).toHaveBeenCalledWith(`Failed to create password with error: ${mockError.message}`);
            expect(next).toHaveBeenCalledWith(mockError);
        });

        it("should return a success response if password creation and customer update are successful", async (): Promise<void> => {
            const mockValidation = {error: null, value: {password: "Password123!"}};

            jest.spyOn(PasswordValidator, "validateCreatePasswordRequestBody")
                .mockReturnValue(mockValidation as unknown as ValidationResult);

            req.service_data = {
                verified_user: {
                    id: "user-123",
                    login_type: LoginTypes.CUSTOMER_LOGIN,
                    is_self_onboarded: true
                }
            };

            (CustomerServiceImpl.getInstance().update as jest.Mock).mockResolvedValue(true);

            const mockJwt = "mock-jwt";
            jest.spyOn(AuthenticationService, "generateJWT").mockReturnValue(mockJwt);
            (AuthenticationService.verifyJwt as jest.Mock).mockResolvedValue({
                user: req.service_data.verified_user
            });

            controller["handleSuccessResponse"] = jest.fn();

            await controller.createHandler(req as any, res as any, next);

            expect(controller["handleSuccessResponse"]).toHaveBeenCalledWith(
                res,
                req.service_data.verified_user,
                false,
                HttpStatuses.HTTP_STATUS_CREATED
            );
        });
    });

    describe("refreshJwtTokenHandler", (): void => {
        it("should log error and handle fail response when an error occurs", async (): Promise<void> => {
            const mockError = new Error("Test error");

            controller["handleFailResponse"] = jest.fn();

            const req = {service_data: {verified_user: {}}};

            jest.spyOn(AuthenticationService, "generateJWT").mockImplementationOnce((): never => {
                throw mockError;
            });

            await controller.refreshJwtTokenHandler(req as any, res as any, next);

            expect(logger.error).toHaveBeenCalledWith(`Error refreshing JWT token: ${mockError.message}`);

            expect(controller["handleFailResponse"]).toHaveBeenCalledWith(
                res,
                new HttpError(HttpError.NOT_AUTHORIZED, "Internal server error"),
                HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
            );
        });
    });
});
