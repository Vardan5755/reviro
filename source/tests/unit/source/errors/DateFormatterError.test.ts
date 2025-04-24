import {constants as HttpStatuses} from "http2";
import {DateFormatterError} from "@errors/DateFormatterError";
import {createLogger} from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("DateFormatterError", (): void => {
    const mockLogger = createLogger(module);

    it("should create an instance with correct properties for a known error code", (): void => {
        const error = new DateFormatterError(
            DateFormatterError.FORMATTING_ERROR,
            "Formatting error occurred"
        );

        expect(error).toBeInstanceOf(DateFormatterError);
        expect(error.name).toBe("DateFormatterError");
        expect(error.code).toBe(DateFormatterError.FORMATTING_ERROR);
        expect(error.message).toBe("Formatting error occurred");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should create an instance with default message when none is provided", (): void => {
        const error = new DateFormatterError(DateFormatterError.FORMATTING_ERROR, "error occurred");

        expect(error.message).toBe("error occurred");
    });

    it("should log a warning and set status to HTTP_STATUS_BAD_REQUEST for unknown error code", (): void => {
        const unknownCode = "UNKNOWN_CODE";
        const error = new DateFormatterError(unknownCode, "Unknown error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(mockLogger.warn).toHaveBeenCalledWith(
            `Unknown error status code ${unknownCode}`
        );
    });
});
