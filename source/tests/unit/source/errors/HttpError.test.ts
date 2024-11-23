import { HttpError } from "@errors/HttpError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("HttpError", (): void =>
{
    let loggerMock: jest.Mock;

    beforeEach((): void =>
    {
        loggerMock = createLogger(module).warn as jest.Mock;
    });

    it("should instantiate HttpError with correct properties", (): void =>
    {
        const error = new HttpError(HttpError.NOT_FOUND, "Not Found");

        expect(error).toBeInstanceOf(HttpError);
        expect(error.code).toBe(HttpError.NOT_FOUND);
        expect(error.message).toBe("Not Found");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should set default message if no message is provided", (): void =>
    {
        const error = new HttpError(HttpError.NOT_AUTHORIZED);

        expect(error.message).toBe("");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);
    });

    it("should return the correct status code for NOT_SUPPORTED_METHOD", (): void =>
    {
        const error = new HttpError(HttpError.NOT_SUPPORTED_METHOD, "Method Not Allowed");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_METHOD_NOT_ALLOWED);
    });

    it("should log a warning for an unknown error code", (): void =>
    {
        const error = new HttpError("UNKNOWN_ERROR", "Unknown Error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(loggerMock).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR");
    });

    it("should return bad request status for an invalid error code", (): void =>
    {
        const error = new HttpError("INVALID_CODE", "Invalid Error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should return unauthorized status for NOT_AUTHORIZED error code", (): void =>
    {
        const error = new HttpError(HttpError.NOT_AUTHORIZED, "Unauthorized");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_UNAUTHORIZED);
    });

    it("should return not found status for NOT_FOUND error code", (): void =>
    {
        const error = new HttpError(HttpError.NOT_FOUND, "Not Found");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should return method not allowed status for NOT_SUPPORTED_METHOD error code", (): void =>
    {
        const error = new HttpError(HttpError.NOT_SUPPORTED_METHOD, "Method Not Allowed");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_METHOD_NOT_ALLOWED);
    });
});
