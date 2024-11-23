import { TokenError } from "@errors/TokenError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import Logger = pino.Logger;

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("TokenError", (): void =>
{
    let loggerWarnSpy: jest.SpyInstance;

    beforeAll((): void =>
    {
        const mockLogger: Logger<never, boolean> = createLogger(module);
        loggerWarnSpy = jest.spyOn(mockLogger, "warn");
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should initialize with correct code and message", (): void =>
    {
        const error = new TokenError(TokenError.TOKEN_NOT_FOUND, "Token not found");

        expect(error.code).toBe(TokenError.TOKEN_NOT_FOUND);
        expect(error.message).toBe("Token not found");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should correctly map error codes to HTTP status", (): void =>
    {
        const tokenError = new TokenError(TokenError.TOKEN_NOT_PROVIDED, "Token not provided");
        expect(tokenError.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);

        const tokenExpiredError = new TokenError(TokenError.TOKEN_EXPIRED, "Token expired");
        expect(tokenExpiredError.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);

        const tokenInvalidError = new TokenError(TokenError.TOKEN_INVALID, "Invalid token");
        expect(tokenInvalidError.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);

        const tokenWrongAuthIdError = new TokenError(TokenError.TOKEN_WRONG_AUTH_ID, "Wrong auth ID");
        expect(tokenWrongAuthIdError.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        const tokenNotUpdatableError = new TokenError(TokenError.TOKEN_NOT_UPDATABLE, "Token not updatable");
        expect(tokenNotUpdatableError.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error codes", (): void =>
    {
        const unknownError = new TokenError("UNKNOWN_ERROR_CODE", "Unknown error");

        expect(unknownError.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(loggerWarnSpy).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR_CODE");
    });

    it("should log a warning for unknown error codes", (): void =>
    {
        new TokenError("UNKNOWN_ERROR_CODE", "Unknown error");

        expect(loggerWarnSpy).toHaveBeenCalledTimes(1);
        expect(loggerWarnSpy).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR_CODE");
    });
});
