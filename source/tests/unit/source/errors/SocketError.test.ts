import {SocketError} from "@errors/SocketError";
import {constants as HttpStatuses} from "http2";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("SocketError", (): void => {
    it("should create an instance with correct properties", (): void => {
        const error = new SocketError(SocketError.BROADCAST_FAILED, "Broadcast failure");

        expect(error).toBeInstanceOf(SocketError);
        expect(error.code).toBe(SocketError.BROADCAST_FAILED);
        expect(error.message).toBe("Broadcast failure");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return INTERNAL_SERVER_ERROR for known error codes", (): void => {
        const error1 = new SocketError(SocketError.BROADCAST_FAILED, "Broadcast failure");
        const error2 = new SocketError(SocketError.SETUP_FAILED, "Broadcast failure");

        expect(error1.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
        expect(error2.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should log a warning and return BAD_REQUEST for unknown error codes", (): void => {
        const error = new SocketError("UNKNOWN_CODE", "as");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(logger.warn).toHaveBeenCalledWith("Unknown error status code UNKNOWN_CODE");
    });
});
