import { LoginError } from "@errors/LoginError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import Logger = pino.Logger;

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("LoginError", (): void =>
{
    const logger: Logger<never, boolean> = createLogger(module);

    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should create LoginError instance with LOGIN_FAILED code", (): void =>
    {
        const error = new LoginError(LoginError.LOGIN_FAILED, "Login failed due to incorrect credentials");

        expect(error.code).toBe(LoginError.LOGIN_FAILED);
        expect(error.message).toBe("Login failed due to incorrect credentials");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);
    });

    it("should create LoginError instance with USER_BLOCKED_SOFT code", (): void =>
    {
        const error = new LoginError(LoginError.USER_BLOCKED_SOFT, "User is soft blocked");

        expect(error.code).toBe(LoginError.USER_BLOCKED_SOFT);
        expect(error.message).toBe("User is soft blocked");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_FORBIDDEN);
    });

    it("should create LoginError instance with USER_BLOCKED_HARD code", (): void =>
    {
        const error = new LoginError(LoginError.USER_BLOCKED_HARD, "User is hard blocked");

        expect(error.code).toBe(LoginError.USER_BLOCKED_HARD);
        expect(error.message).toBe("User is hard blocked");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_FORBIDDEN);
    });

    it("should create LoginError instance with IP_BLOCKED_FOR_LOGIN code", (): void =>
    {
        const error = new LoginError(LoginError.IP_BLOCKED_FOR_LOGIN, "IP is blocked for login");

        expect(error.code).toBe(LoginError.IP_BLOCKED_FOR_LOGIN);
        expect(error.message).toBe("IP is blocked for login");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_FORBIDDEN);
    });

    it("should log a warning and return bad request for unknown error code", (): void =>
    {
        const unknownCode = "UNKNOWN_ERROR_CODE";
        const error = new LoginError(unknownCode, "An unknown error occurred");

        expect(error.code).toBe(unknownCode);
        expect(error.message).toBe("An unknown error occurred");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(logger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownCode}`);
    });

    it("should pass custom data to the constructor", (): void =>
    {
        const customData = { userId: "12345" };
        const error = new LoginError(LoginError.LOGIN_FAILED, "Custom login error", customData);

        expect(error.code).toBe(LoginError.LOGIN_FAILED);
        expect(error.message).toBe("Custom login error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);
        expect(error.data).toEqual(customData);
    });
});
