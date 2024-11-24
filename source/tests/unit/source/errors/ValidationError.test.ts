import { ValidationError } from "@errors/ValidationError";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("ValidationError", (): void =>
{
    let logger: pino.Logger;

    beforeEach((): void =>
    {
        logger = createLogger(module);
    });

    it("should create an instance of ValidationError with INPUT code", (): void =>
    {
        const error = new ValidationError(ValidationError.INPUT, "Invalid input data");

        expect(error).toBeInstanceOf(ValidationError);
        expect(error.code).toBe(ValidationError.INPUT);
        expect(error.message).toBe("Invalid input data");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should create an instance of ValidationError with OUTPUT code", (): void =>
    {
        const error = new ValidationError(ValidationError.OUTPUT, "Invalid output data");

        expect(error).toBeInstanceOf(ValidationError);
        expect(error.code).toBe(ValidationError.OUTPUT);
        expect(error.message).toBe("Invalid output data");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should log a warning and default to BAD_REQUEST status for unknown error code", (): void =>
    {
        const warnMock = jest.spyOn(logger, "warn");
        const error = new ValidationError("UNKNOWN_CODE", "Unknown validation error");

        expect(error).toBeInstanceOf(ValidationError);
        expect(error.code).toBe("UNKNOWN_CODE");
        expect(error.message).toBe("Unknown validation error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(warnMock).toHaveBeenCalledWith("Unknown error status code UNKNOWN_CODE");
    });

    it("should return the correct status code for valid input error code", (): void =>
    {
        const error = new ValidationError(ValidationError.INPUT, "Test input validation error");
        expect(error["getStatus"]()).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should return the correct status code for valid output error code", (): void =>
    {
        const error = new ValidationError(ValidationError.OUTPUT, "Test output validation error");
        expect(error["getStatus"]()).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return default BAD_REQUEST status code for unknown error code", (): void =>
    {
        const error = new ValidationError("UNKNOWN_CODE", "Test unknown error code");
        expect(error["getStatus"]()).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });
});
