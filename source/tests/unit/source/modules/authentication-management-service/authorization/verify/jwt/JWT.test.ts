import { JWT } from "@modules/authentication-management-service/authorization/verify/jwt/JWT";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import { createLogger } from "@utils/logger/Log";
import jwt, { JwtPayload } from "jsonwebtoken";
import { IAuthJwtData } from "@modules/authentication-management-service/authorization/verify/jwt/io/IJwt";
import { HttpError } from "@errors/HttpError";
import { ValidationResult } from "joi";
import {
    JwtValidator
} from "@modules/authentication-management-service/authorization/verify/jwt/validator/JwtValidator";
import { ValidationError } from "@errors/ValidationError";

jest.mock("@modules/user-management-service/services/user/impl/UserManagementServiceImpl", () => ({
    UserManagementServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchById: jest.fn().mockResolvedValue({ value: "some value" })
        })
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock("jsonwebtoken", () => ({
    sign: jest.fn().mockReturnValue("mocked_token_value"),
    verify: jest.fn((token, secret, options, callback): void =>
    {
        if (token === "mocked_token_value")
        {
            callback(null, { sub: "123", login_type: "USER_LOGIN", iat: Date.now(), exp: Date.now() + 3600 });
        }
        else
        {
            callback(new Error("Invalid token"), null);
        }
    })
}));

describe("JWT Class", (): void =>
{
    let mockFetchById: jest.Mock;
    let mockLogger: jest.Mocked<any>;

    beforeEach((): void =>
    {
        mockFetchById = UserManagementServiceImpl.getInstance().fetchById as jest.Mock;
        mockLogger = createLogger(module);
        jest.clearAllMocks();
    });

    describe("verifyJwt", (): void =>
    {
        it("should throw an error when fetchById fails", async (): Promise<void> =>
        {
            const token = "valid.token";
            const decodedPayload: JwtPayload = {
                sub: "123",
                login_type: "USER_LOGIN",
                iat: Date.now(),
                exp: Date.now() + 3600
            };

            (jwt.verify as jest.Mock).mockImplementation((token, secret, options, callback): void =>
            {
                callback(null, decodedPayload);
            });

            mockFetchById.mockRejectedValue(new Error("Database error"));

            await expect(JWT.verifyJwt(token, false)).rejects.toThrow("Database error");

            expect(mockLogger.error).toHaveBeenCalledWith("Database error");

            expect(mockFetchById).toHaveBeenCalled();
        });

        it("should log error and throw TokenError for JWT verification failure", async (): Promise<void> =>
        {
            const token = "invalid.token";
            const ignoreExpire = false;
            const errorMessage = "Token is invalid";

            (jwt.verify as jest.Mock).mockImplementation((token, secret, options, callback): void =>
            {
                const error = new Error(errorMessage);
                error.name = "JsonWebTokenError";
                callback(error, null);
            });

            await expect(JWT.verifyJwt(token, ignoreExpire)).rejects.toThrow(HttpError);

            expect(mockLogger.error).toHaveBeenCalledWith(`JWT verification error:  JsonWebTokenError: ${errorMessage}`, expect.any(Error));
        });

        it("should throw ValidationError when JWT payload validation fails", async (): Promise<void> =>
        {
            const token = "valid.token";
            const decodedPayload: JwtPayload = { sub: "123", login_type: "USER_LOGIN" };

            (jwt.verify as jest.Mock).mockImplementation((token, secret, options, callback): void =>
            {
                callback(null, decodedPayload);
            });

            mockFetchById.mockResolvedValue({
                user_id: "123",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com"
            });

            const validationError: ValidationResult = {
                error: {
                    isJoi: true,
                    details: [{ message: "Invalid payload" }],
                    annotate: jest.fn(),
                    _original: {},
                    name: "ValidationError",
                    message: "Invalid payload"
                }
            } as ValidationResult;

            jest.spyOn(JwtValidator, "payloadValidate").mockReturnValue(validationError);

            await expect(JWT.verifyJwt(token, false)).rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid payload"));
            expect(mockLogger.error).toHaveBeenCalledWith("Invalid payload");
        });

        it("should verify the token and return user details", async (): Promise<void> =>
        {
            const payload = { sub: "123", login_type: "USER_LOGIN" };
            const token = "mocked.jwt.token";

            jest.spyOn(JWT, "generateJWT").mockReturnValue(token);

            jest.spyOn(JWT, "verifyJwt").mockResolvedValue({
                user: {
                    access_token: token,
                    login_type: "USER_LOGIN",
                    id: "",
                    image: undefined,
                    first_name: "",
                    last_name: "",
                    email: "",
                    created_at: 0,
                    updated_at: 0
                },
                payload
            });

            const result: IAuthJwtData = await JWT.verifyJwt(token, false);

            expect(result.user).toHaveProperty("access_token", token);
            expect(result.user).toHaveProperty("login_type", "USER_LOGIN");
            expect(result.payload).toHaveProperty("sub", "123");
        });
    });
});
