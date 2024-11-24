import { InstantiationError } from "@errors/InstantiationError";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("InstantiationError", (): void =>
{
    let logger: pino.Logger;

    beforeAll((): void =>
    {
        logger = createLogger(module);
    });

    it("should instantiate with correct code, message, and status", (): void =>
    {
        const error = new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Test error message");

        expect(error.code).toBe(InstantiationError.NOT_INSTANTIABLE);
        expect(error.message).toBe("Test error message");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_CONFLICT);
    });

    it("should use default message if no message is provided", (): void =>
    {
        const error = new InstantiationError(InstantiationError.NOT_INSTANTIABLE);

        expect(error.message).toBe("");
    });

    it("should set status to HTTP_STATUS_CONFLICT for NOT_INSTANTIABLE", (): void =>
    {
        const error = new InstantiationError(InstantiationError.NOT_INSTANTIABLE);

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_CONFLICT);
    });

    it("should warn with the logger for an unknown error code", (): void =>
    {
        const unknownCode = "UNKNOWN_ERROR_CODE";
        const error = new InstantiationError(unknownCode);

        expect(logger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownCode}`);
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error code", (): void =>
    {
        const unknownCode = "UNKNOWN_ERROR_CODE";
        const error = new InstantiationError(unknownCode);

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });
});
