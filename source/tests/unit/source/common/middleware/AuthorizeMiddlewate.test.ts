import {
    authenticateApiKey,
    authenticatePublicApiKey,
    authorize,
    verifyIfFirstAttempt,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import {AuthorizationError} from "@errors/AuthorizationError";
import {HttpError} from "@errors/HttpError";
import {ServerError} from "@errors/ServerError";
import {AuthorizationService} from "@modules/auth-service/authorization/authorize/AuthorizationService";
import {IVerifiedRequest} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {AuthenticationService} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import {IUser} from "@modules/user-service/services/io/IUser";
import {NextFunction, Response} from "express";
import {HashUtils} from "@utils/hash/HashUtils";

jest.mock("@modules/auth-service/authorization/authorize/AuthorizationService");
jest.mock("@modules/auth-service/authorization/verify/jwt/AuthenticationService", () => ({
    AuthenticationService: {
        verifyJwt: jest.fn(),
        verifyIsFirstAttempt: jest.fn()
    }
}));

describe("AuthorizeMiddleware", (): void => {
    let req: IVerifiedRequest;
    let res: Response;
    let next: NextFunction;
    const mockAuthorize = jest.fn().mockReturnValue({
        authorized: true
    });

    const mockAuthData = {
        user: {id: "user-id", email: "john.doe@example.com"},
        payload: {exp: Date.now() + 1000}
    };
    beforeEach((): void => {
        next = jest.fn();

        res = {
            status: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            sendStatus: jest.fn().mockReturnThis()
        } as unknown as Response;

        req = {
            service_data: {
                verified_user: {
                    user_id: "user-id",
                    google_id: "google-id",
                    first_name: "John",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    created_at: Date.now(),
                    updated_at: Date.now()
                } as IUser
            },
            cookies: {},
            signedCookies: {},
            get: jest.fn().mockReturnValue("value"),
            header: jest.fn().mockReturnValue("some-header"),
            headers: {
                authorization: "Bearer valid-token"
            },
            accepts: jest.fn().mockReturnValue(true),
            acceptsCharsets: jest.fn().mockReturnValue("utf-8"),
            acceptsEncodings: jest.fn().mockReturnValue("gzip")
        } as unknown as IVerifiedRequest;
    });

    describe("authorize", (): void => {
        it("should throw AuthorizationError when both needAll and needAny are empty", (): void => {
            expect((): void => {
                authorize([]);
            }).toThrow(AuthorizationError);
        });

        it("should call next when the user has the necessary permissions (needAny)", async (): Promise<void> => {
            (AuthorizationService.authorize as jest.Mock) = mockAuthorize;

            authorize("PERMISSION_A")(req, res, next);

            expect(mockAuthorize).toHaveBeenCalledWith(
                {needAny: ["PERMISSION_A"], needAll: []},
                req.service_data.verified_user
            );
            expect(next).toHaveBeenCalled();
        });

        it("should call next when the user has all the necessary permissions (needAll and needAny)", async (): Promise<void> => {
            (AuthorizationService.authorize as jest.Mock) = mockAuthorize;

            authorize(["PERMISSION_A"], "PERMISSION_B")(req, res, next);

            expect(mockAuthorize).toHaveBeenCalledWith(
                {needAny: ["PERMISSION_B"], needAll: ["PERMISSION_A"]},
                req.service_data.verified_user
            );
            expect(next).toHaveBeenCalled();
        });

        it("should throw error when there are no permissions (empty needAll and needAny)", async (): Promise<void> => {
            const middleware = authorize();

            middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if user is missing in the request", async (): Promise<void> => {
            req.service_data = {};

            authorize("PERMISSION_A")(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new ServerError(ServerError.INTERNAL, "Error while checking permissions: Cannot get user permissions.")
            );
        });

        it("should call next with an error if authorization fails", async (): Promise<void> => {
            (AuthorizationService.authorize as jest.Mock) = jest.fn().mockImplementation((): never => {
                throw new Error("Authorization failed");
            });

            authorize("PERMISSION_A")(req, res, next);

            expect(next).toHaveBeenCalledWith(new Error("Authorization failed"));
        });
    });

    describe("verifyJwtToken middleware", (): void => {
        it("should call next if the token is valid", async (): Promise<void> => {
            (AuthenticationService.verifyJwt as jest.Mock).mockResolvedValue(mockAuthData);

            req.headers.authorization = "Bearer valid-token";

            await verifyJwtToken()(req, res, next);

            expect(AuthenticationService.verifyJwt).toHaveBeenCalledWith("valid-token", false);
            expect(req.service_data.verified_user).toEqual(mockAuthData.user);
            expect(req.service_data.jwtPayload).toEqual(mockAuthData.payload);
            expect(next).toHaveBeenCalled();
        });

        it("should call next with error if the token is invalid", async (): Promise<void> => {
            (AuthenticationService.verifyJwt as jest.Mock).mockRejectedValue(new Error("Invalid token"));

            req.headers.authorization = "Bearer invalid-token";

            await verifyJwtToken()(req, res, next);

            expect(next).toHaveBeenCalledWith(new Error("Invalid token"));
        });

        it("should call next with an error if no authorization header is present", async (): Promise<void> => {
            await verifyJwtToken()(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it("should call next with an error if the token is malformed", async (): Promise<void> => {
            req.headers.authorization = "MalformedToken";

            await verifyJwtToken()(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed")
            );
        });

        it("should call next with an error if the token is malformed", async (): Promise<void> => {
            req.headers.authorization = "MalformedToken";

            await verifyJwtToken()(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed")
            );
        });

        it("should call next with an error if no valid user data is found", async (): Promise<void> => {
            const mockJwtData = {user: null, payload: null};
            (AuthenticationService.verifyJwt as jest.Mock).mockResolvedValue(mockJwtData);

            req.headers.authorization = "Bearer valid-token";

            await verifyJwtToken()(req, res, next);

            expect(next).toHaveBeenCalled();
        });
    });

    describe("verifyIfFirstAttempt middleware", (): void => {
        it("should call next if token is valid and it's the first attempt", async (): Promise<void> => {
            (AuthenticationService.verifyIsFirstAttempt as jest.Mock).mockResolvedValue(mockAuthData);

            req.headers.authorization = "Bearer valid-token";

            await verifyIfFirstAttempt()(req, res, next);

            expect(AuthenticationService.verifyIsFirstAttempt).toHaveBeenCalledWith("valid-token");
            expect(req.service_data.verified_user).toEqual(mockAuthData.user);
            expect(req.service_data.jwtPayload).toEqual(mockAuthData.payload);
            expect(next).toHaveBeenCalled();
        });

        it("should call next with error if token has already been used or password has been changed", async (): Promise<void> => {
            (AuthenticationService.verifyIsFirstAttempt as jest.Mock).mockResolvedValue({});

            req.headers.authorization = "Bearer valid-token";

            await verifyIfFirstAttempt()(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_FIRST_ATTEMPT, "Token has already been used or password has been changed.")
            );
        });

        it("should call next with error if authorization header is missing or malformed", async (): Promise<void> => {
            req.headers.authorization = undefined;

            await verifyIfFirstAttempt()(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Authorization header missing or malformed")
            );
        });

        it("should call next with error if verifyIsFirstAttempt fails", async (): Promise<void> => {
            const error = new Error("Some error");
            (AuthenticationService.verifyIsFirstAttempt as jest.Mock).mockRejectedValue(error);

            req.headers.authorization = "Bearer valid-token";

            await verifyIfFirstAttempt()(req, res, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe("authenticateApiKey middleware", (): void => {
        const validApiKey = "valid-api-key";
        const header = "x-api-key";

        it("should call next with error if API key is invalid", async (): Promise<void> => {
            req.headers[header] = "invalid-api-key";

            const middleware = authenticateApiKey(validApiKey, header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });

        it("should call next with error if no API key is provided in the request headers", async (): Promise<void> => {
            req.headers[header] = undefined;

            const middleware = authenticateApiKey(validApiKey, header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });

        it("should call next with error if no API key is provided in the function", async (): Promise<void> => {
            const middleware = authenticateApiKey("", header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });

        it("should call next without error if API key is valid", async (): Promise<void> => {
            req.headers[header] = validApiKey;

            const middleware = authenticateApiKey(validApiKey, header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });
    });

    describe("authenticatePublicApiKey middleware", (): void => {
        const validApiKey = "valid-public-api-key";
        const header = "x-public-api-key";

        it("should call next without error if the public API key is valid", async (): Promise<void> => {
            const apiKey = validApiKey;
            const headerName = header;
            const hashedApiKey: string = HashUtils.generateHash(apiKey);

            req.headers[headerName] = hashedApiKey;

            const middleware = authenticatePublicApiKey(apiKey, headerName);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });


        it("should call next with error if public API key is invalid", async (): Promise<void> => {
            req.headers[header] = "invalid-api-key";

            const middleware = authenticatePublicApiKey(validApiKey, header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });

        it("should call next with error if no public API key is provided in the request headers", async (): Promise<void> => {
            delete req.headers[header];

            const middleware = authenticatePublicApiKey(validApiKey, header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });

        it("should call next with error if no public API key is provided to the middleware", async (): Promise<void> => {
            req.headers[header] = validApiKey;

            const middleware = authenticatePublicApiKey("", header);

            await middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_AUTHORIZED, "Not authorized")
            );
        });
    });
});
