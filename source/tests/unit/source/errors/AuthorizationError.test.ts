import { AuthorizationError } from "@errors/AuthorizationError";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
const logger: pino.Logger = createLogger(module);
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("AuthorizationError", (): void =>
{
    const unknownErrorCode = "UNKNOWN_CODE";

    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should create an instance with correct properties for AUTHORIZATION_FAILED", (): void =>
    {
        const error = new AuthorizationError(AuthorizationError.AUTHORIZATION_FAILED, "Authorization failed");

        expect(error).toBeInstanceOf(AuthorizationError);
        expect(error.code).toBe(AuthorizationError.AUTHORIZATION_FAILED);
        expect(error.message).toBe("Authorization failed");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);
    });

    it("should create an instance with correct properties for NEED_PERMISSION", (): void =>
    {
        const error = new AuthorizationError(AuthorizationError.NEED_PERMISSION, "Permission required");

        expect(error).toBeInstanceOf(AuthorizationError);
        expect(error.code).toBe(AuthorizationError.NEED_PERMISSION);
        expect(error.message).toBe("Permission required");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_FORBIDDEN);
    });

    it("should create an instance with correct properties for NEED_SELF_PERMISSION", (): void =>
    {
        const error = new AuthorizationError(AuthorizationError.NEED_SELF_PERMISSION, "Self permission required");

        expect(error).toBeInstanceOf(AuthorizationError);
        expect(error.code).toBe(AuthorizationError.NEED_SELF_PERMISSION);
        expect(error.message).toBe("Self permission required");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_FORBIDDEN);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error code and log a warning", (): void =>
    {
        const error = new AuthorizationError(unknownErrorCode, "Unknown error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(logger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownErrorCode}`);
    });

    it("should log a warning for unknown error code in getStatus method", (): void =>
    {
        const error = new AuthorizationError(unknownErrorCode, "Unknown error");

        error["getStatus"]();

        expect(logger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownErrorCode}`);
    });
});
