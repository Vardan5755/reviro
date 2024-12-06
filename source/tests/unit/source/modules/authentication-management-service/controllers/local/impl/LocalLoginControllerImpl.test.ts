import {
    LocalLoginControllerImpl
} from "@modules/authentication-management-service/controllers/local/impl/LocalLoginControllerImpl";
import { JWT } from "@modules/authentication-management-service/authorization/verify/jwt/JWT";
import { constants as HttpStatuses } from "node:http2";
import { NextFunction, Request, Response } from "express";
import {
    LoginDataValidator
} from "@modules/authentication-management-service/controllers/validator/LoginDataValidator";
import {
    LocalLoginController
} from "@modules/authentication-management-service/controllers/local/LocalLoginController";

jest.mock("@modules/authentication-management-service/controllers/io/AuthConfig");
jest.mock("@modules/authentication-management-service/authorization/verify/jwt/JWT", () => ({
    JWT: {
        generateJWT: jest.fn().mockImplementationOnce((data): string => `custom.jwt.token.${data.user}`),
        verifyJwt: jest.fn().mockImplementationOnce((token) =>
            token === "custom.jwt.token.example"
                ? { user: "example", verified: true }
                : { error: "Invalid token" }
        )
    }
}));

jest.mock("@utils/response/ServiceResponse", () => ({
    ServiceResponse: jest.fn().mockImplementation(() => ({
        setStatus: jest.fn().mockReturnThis(),
        setOutcome: jest.fn().mockReturnThis(),
        send: jest.fn()
    }))
}));

jest.mock("passport", () => ({
    authenticate: jest.fn(() => (next: () => any): any => next())
}));

describe("LocalLoginControllerImpl", (): void =>
{
    let controller: LocalLoginControllerImpl;
    let res: Response;

    beforeEach((): void =>
    {
        res = {
            send: jest.fn(),
            status: jest.fn().mockReturnThis(),
            setOutcome: jest.fn().mockReturnThis()
        } as unknown as Response;

        controller = LocalLoginControllerImpl.getInstance() as LocalLoginControllerImpl;
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should prevent direct instantiation", (): void =>
        {
            expect((): LocalLoginControllerImpl => new LocalLoginControllerImpl((): void =>
            {
            })).toThrow();
        });

        it("should return the same instance on subsequent calls", (): void =>
        {
            const instance1: LocalLoginController = LocalLoginControllerImpl.getInstance();
            const instance2: LocalLoginController = LocalLoginControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("loginAuthHandler", (): void =>
    {
        it("should return a bad request response if validation fails", (): void =>
        {
            const validationError = { error: { message: "Invalid login type" } };
            jest.spyOn(LoginDataValidator, "validateLoginRequestBody").mockReturnValue(validationError as any);

            const req = { body: { login_type: "local" } } as unknown as Request;
            const next = jest.fn();

            const controllerWithMethod = controller as unknown as { handleFailResponse: jest.Mock };
            jest.spyOn(controllerWithMethod, "handleFailResponse").mockImplementation((res, error, statusCode): void =>
            {
                res.status(statusCode).setOutcome(error).send();
            });

            controller.loginAuthHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("loginHandler", (): void =>
    {
        it("should handle a successful login", async (): Promise<void> =>
        {
            const mockAuthData = {
                user: {
                    id: "user-id",
                    login_type: "local",
                    access_token: "some-access-token",
                    image: undefined,
                    first_name: "John",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    created_at: 0,
                    updated_at: 0
                },
                payload: { id: "user-id", login_type: "local" }
            };

            const generateJWTMock = jest.spyOn(JWT, "generateJWT").mockReturnValue("mocked.jwt.token");
            const verifyJwtMock = jest.spyOn(JWT, "verifyJwt").mockResolvedValue(mockAuthData);

            const req = { user: { id: "user-id", login_type: "local" } } as unknown as Request;

            await controller.loginHandler(req, res, jest.fn());

            expect(generateJWTMock).toHaveBeenCalledWith(
                { login_type: "local" },
                expect.objectContaining({ subject: "user-id", expiresIn: "1d" })
            );
            expect(verifyJwtMock).toHaveBeenCalledTimes(1);
        });

        it("should handle an error during login", async (): Promise<void> =>
        {
            const error = new Error("JWT error");
            jest.spyOn(JWT, "generateJWT").mockImplementation((): never =>
            {
                throw error;
            });

            const req = {
                user: { login_type: "some_value", id: "user_id" },
                body: { login_type: "some_value" }
            } as unknown as Request;
            const next: NextFunction = jest.fn();

            await controller.loginHandler(req, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe("logoutHandler", (): void =>
    {
        it("should clear the cookie and redirect to login route", async (): Promise<void> =>
        {
            const res: Partial<Response> = { clearCookie: jest.fn(), redirect: jest.fn() };
            const req: Partial<Request> = {};
            const next: NextFunction = jest.fn();

            await controller.logoutHandler(req as any, res as Response, next);

            expect(res.clearCookie).toHaveBeenCalledWith("access_token");
            expect(res.redirect).toHaveBeenCalledWith("/api/v1/auth/login");
        });
    });
});
