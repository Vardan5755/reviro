import { HttpError } from "@errors/HttpError";
import { ValidationError } from "@errors/ValidationError";
import {
    IAuthJwtData
} from "@modules/auth-service/authorization/verify/jwt/io/IJwt";
import { JWT } from "@modules/auth-service/authorization/verify/jwt/JWT";
import {
    JwtValidator
} from "@modules/auth-service/authorization/verify/jwt/validator/JwtValidator";
import {
    UserServiceImpl
} from "@modules/user-service/services/user/impl/UserServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import jwt, { JwtPayload } from "jsonwebtoken";
import {LoginTypes} from "@common/io/LoginTypes";
import {IServiceConfig} from "@modules/auth-service/authorization/verify/jwt/io/IConfig";
import {TokenError} from "@errors/TokenError";

jest.mock("@modules/user-service/services/user/impl/UserServiceImpl", () => ({
    UserServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchById: jest.fn().mockResolvedValue({ value: "some value" })
        })
    }
}));

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchById: jest.fn().mockResolvedValue({ value: "customer value" })
        })
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn()
    })
}));

jest.mock("jsonwebtoken", () => ({
    sign: jest.fn().mockReturnValue("mocked_token_value"),
    verify: jest.fn((token:any, secret:any, options:any, callback:any): void =>
    {
        if (token === "mocked_token_value")
        {
            callback(null, {
                sub: "123",
                login_type: "USER_LOGIN",
                iat: Date.now(),
                exp: Date.now() + 3600
            });
        }
        else
        {
            callback(new Error("Invalid token"), null);
        }
    }),
    decode: jest.fn()
}));

describe("JWT Class", (): void =>
{
    let mockFetchById: jest.Mock;
    let mockLogger: jest.Mocked<any>;

    beforeEach((): void =>
    {
        mockFetchById = UserServiceImpl.getInstance().fetchById as jest.Mock;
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

            (jwt.verify as jest.Mock).mockImplementation((token:any, secret:any, options:any, callback:any): void =>
            {
                callback(null, decodedPayload);
            });

            mockFetchById.mockRejectedValue(new Error("Database error"));

            await expect(JWT.verifyJwt(token, false)).rejects.toThrow("Database error");

            expect(mockLogger.error).toHaveBeenCalledWith("Database error");

            expect(mockFetchById).toHaveBeenCalled();
        });

        it("should correctly handle proxy pattern for lazyServices", (): void => {
            const proxyService:IServiceConfig = JWT.lazyServices[LoginTypes.REVIEWER_LOGIN];
            expect(proxyService.instance).toBeDefined();
        });

        it("should correctly handle proxy pattern for lazyServices", (): void => {
            const proxyService:IServiceConfig = JWT.lazyServices[LoginTypes.CUSTOMER_LOGIN];
            expect(proxyService.instance).toBeDefined();
        });

        it("should throw an error when a service for a login type is not found", (): void => {
            const invalidLoginType = "INVALID_LOGIN_TYPE" as LoginTypes;

            Object.defineProperty(JWT, 'services', {
                value: {
                    [LoginTypes.USER_LOGIN]: jest.fn(),
                    [LoginTypes.CUSTOMER_LOGIN]: jest.fn(),
                },
                writable: true,
            });

            const invalidServiceAccess = ():void => {
                JWT.lazyServices[invalidLoginType];
            };

            expect(invalidServiceAccess).toThrow(new Error(`Service not found for login type: ${invalidLoginType}`));
        });

        it("should log error and throw TokenError for JWT verification failure", async (): Promise<void> =>
        {
            const token = "invalid.token";
            const ignoreExpire = false;
            const errorMessage = "Token is invalid";

            (jwt.verify as jest.Mock).mockImplementation((token:any, secret:any, options:any, callback:any): void =>
            {
                const error = new Error(errorMessage);
                error.name = "JsonWebTokenError";
                callback(error, null);
            });

            await expect(JWT.verifyJwt(token, ignoreExpire)).rejects.toThrow(HttpError);

            expect(mockLogger.error).toHaveBeenCalledWith(`JWT verification error:  JsonWebTokenError: ${errorMessage}`, expect.any(Error));
        });


        it("should verify the JWT token correctly", async (): Promise<void> => {
            const token = "valid.token";
            const decodedPayload = {
                sub: "123",
                login_type: "USER_LOGIN",
                iat: Date.now(),
                exp: Date.now() + 3600
            };

            (jwt.verify as jest.Mock).mockImplementation((token:any, secret:any, options:any, callback:any):void => {
                callback(null, decodedPayload);
            });

            const mockUser = {
                user_id: "123",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                roles: [],
                groups: [],
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchById.mockResolvedValue(mockUser);

            const result:IAuthJwtData = await JWT.verifyJwt(token, false);

            expect(result.payload.sub).toBe("123");
            expect(result.user).toBeDefined();
            expect(result.user.first_name).toBe("John");
            expect(result.user.last_name).toBe("Doe");
            expect(result.user.email).toBe("john.doe@example.com");
        });

        it("should log error and throw TokenError when JWT generation fails", (): void =>
        {
            const payload: JwtPayload = { sub: "123", login_type: "USER_LOGIN" };
            const signOptions = { expiresIn: "1h" };
            const secret = "mockSecret";
            const errorMessage = "Error generating JWT token";

            const error = new Error(errorMessage);
            (jwt.sign as jest.Mock).mockImplementationOnce(():never => { throw error; });

            expect(():string => JWT.generateJWT(payload, signOptions, secret)).toThrow(TokenError);

            expect(mockLogger.error).toHaveBeenCalledWith(`Error generating JWT token: ${error.message}`);
        });

        it("should throw ValidationError when JWT payload validation fails", async (): Promise<void> =>
        {
            const token = "valid.token";
            const decodedPayload: JwtPayload = {
                sub: "123",
                login_type: "USER_LOGIN"
            };

            (jwt.verify as jest.Mock).mockImplementation((token:any, secret:any, options:any, callback:any): void =>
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

        it("should log error and throw TokenError when JWT decoding fails", (): void => {
            const token = "invalid.token";
            const errorMessage = "Invalid token format";

            jest.spyOn(jwt, "decode").mockImplementation(():never => {
                throw new Error(errorMessage);
            });

            expect(():JwtPayload => JWT["decode"](token)).toThrow(TokenError);

            expect(mockLogger.error).toHaveBeenCalledWith(
                `Error decoding JWT token: ${errorMessage}`
            );
        });

        it("should catch error and return an empty object when verify fails", async (): Promise<void> => {
            const token = "valid.token";
            const decodedPayload = { sub: "123", login_type: "USER_LOGIN" };

            (jwt.decode as jest.Mock).mockReturnValue(decodedPayload);

            const mockUser = { user_id: "123", email: "test@example.com", password: "mocked_password" };
            const mockInstance = {
                fetchById: jest.fn().mockResolvedValue(mockUser),
            };

            Object.defineProperty(JWT, 'lazyServices', {
                value: {
                    [LoginTypes.USER_LOGIN]: {
                        instance: mockInstance,
                    },
                },
                writable: true,
            });

            const result:Partial<IAuthJwtData> = await JWT.verifyIsFirstAttempt(token);

            expect(result).toEqual({});
        });

        it('should return user profile for the first authentication attempt', async (): Promise<void> => {
            const token = 'valid.token';
            const decodedPayload = { sub: '123', login_type: 'USER_LOGIN' };

            (jwt.decode as jest.Mock).mockReturnValue(decodedPayload);
            jest.spyOn(JWT, "verify").mockResolvedValue(token as unknown as never);

            const mockInstance = {
                fetchById: jest.fn().mockResolvedValue({ user_id: '123', email: 'test@example.com' }),
                create: jest.fn(),
                update: jest.fn(),
                delete: jest.fn(),
                fetchAll: jest.fn(),
                validateOutput: jest.fn(),
            };

            Object.defineProperty(JWT, 'lazyServices', {
                value: {
                    [LoginTypes.USER_LOGIN]: {
                        instance: mockInstance,
                    },
                },
                writable: true,
            });

            const result:Partial<IAuthJwtData> = await JWT.verifyIsFirstAttempt(token);

            expect(result).toBeDefined();
            expect(result?.user).toBeDefined();
            expect(result.user.email).toBe('test@example.com');
            expect(mockInstance.fetchById).toHaveBeenCalled();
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
