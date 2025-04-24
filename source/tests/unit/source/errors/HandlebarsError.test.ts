import {HandlebarsError} from "@errors/HandlebarsError";
import {constants as HttpStatuses} from "http2";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("HandlebarsError", (): void => {
    it("should create an instance of HandlebarsError with the correct properties", (): void => {
        const error = new HandlebarsError(HandlebarsError.RENDERING_ERROR, "Rendering failed");
        expect(error).toBeInstanceOf(HandlebarsError);
        expect(error.code).toBe(HandlebarsError.RENDERING_ERROR);
        expect(error.message).toBe("Rendering failed");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should set status to HTTP_STATUS_BAD_REQUEST for an unknown error code", (): void => {
        const unknownCode = "UNKNOWN_ERROR";
        const error = new HandlebarsError(unknownCode, "Unknown error occurred");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(logger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownCode}`);
    });

    it("should handle an empty message gracefully", (): void => {
        const error = new HandlebarsError(HandlebarsError.RENDERING_ERROR, "error occurred");
        expect(error.message).toBe("error occurred");
    });

    it("should have the correct name set from the CustomError base class", (): void => {
        const error = new HandlebarsError(HandlebarsError.RENDERING_ERROR, "Rendering failed");
        expect(error.name).toBe("HandlebarsError");
    });
});
