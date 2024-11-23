import { UserError } from "@errors/UserError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";
import { AuthorizationError } from "@errors/AuthorizationError";
import pino from "pino";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("UserError", (): void =>
{
    let loggerMock: jest.Mocked<pino.Logger>;

    beforeEach((): void =>
    {
        loggerMock = createLogger() as jest.Mocked<pino.Logger>;
    });

    test("should create an instance with valid error code and message", (): void =>
    {
        const userError = new UserError(UserError.USER_NOT_FOUND, "User not found");

        expect(userError).toBeInstanceOf(UserError);
        expect(userError.code).toBe(UserError.USER_NOT_FOUND);
        expect(userError.message).toBe("User not found");
        expect(userError.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    test("should correctly map USER_NOT_FOUND to HTTP_STATUS_NOT_FOUND", (): void =>
    {
        const userError = new UserError(UserError.USER_NOT_FOUND, "User not found");

        expect(userError.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    test("should correctly map USER_REFERRAL_NOT_FOUND to HTTP_STATUS_NOT_FOUND", (): void =>
    {
        const userError = new UserError(UserError.USER_REFERRAL_NOT_FOUND, "Referral not found");

        expect(userError.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    test("should correctly map USER_NOT_BLOCKED to HTTP_STATUS_BAD_REQUEST", (): void =>
    {
        const userError = new UserError(UserError.USER_NOT_BLOCKED, "User is not blocked");

        expect(userError.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    test("should log a warning for an unknown error code and return HTTP_STATUS_BAD_REQUEST", (): void =>
    {
        const unknownErrorCode = "UNKNOWN_CODE";

        const error = new AuthorizationError(unknownErrorCode, "Unknown error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(loggerMock.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownErrorCode}`);
    });

    test("should return the correct status for valid error codes", (): void =>
    {
        const validErrorCodes = [
            { code: UserError.USER_NOT_FOUND, expectedStatus: HttpStatuses.HTTP_STATUS_NOT_FOUND },
            { code: UserError.USER_REFERRAL_NOT_FOUND, expectedStatus: HttpStatuses.HTTP_STATUS_NOT_FOUND },
            { code: UserError.USER_NOT_BLOCKED, expectedStatus: HttpStatuses.HTTP_STATUS_BAD_REQUEST }
        ];

        validErrorCodes.forEach(({ code, expectedStatus }: { code: string; expectedStatus: number }): void =>
        {
            const userError = new UserError(code, "Some message");
            expect(userError.status).toBe(expectedStatus);
        });
    });

    test("should create error instance with default status for unknown error code", (): void =>
    {
        const userError = new UserError("UNKNOWN_ERROR", "Some unknown error occurred");

        expect(userError.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(loggerMock.warn).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR");
    });
});
