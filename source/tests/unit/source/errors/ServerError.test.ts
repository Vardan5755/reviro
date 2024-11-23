import { ServerError } from "@errors/ServerError";
import { constants as HttpStatuses } from "http2";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("ServerError", (): void =>
{
    let logger: any;

    beforeEach((): void =>
    {
        logger = require("@utils/logger/Log").createLogger(module);
    });

    it("should instantiate with INTERNAL error code", (): void =>
    {
        const error = new ServerError(ServerError.INTERNAL, "Internal server error");

        expect(error.code).toBe(ServerError.INTERNAL);
        expect(error.message).toBe("Internal server error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should instantiate with REQUEST_TIMEOUT error code", (): void =>
    {
        const error = new ServerError(ServerError.REQUEST_TIMEOUT, "Request timeout");

        expect(error.code).toBe(ServerError.REQUEST_TIMEOUT);
        expect(error.message).toBe("Request timeout");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_GATEWAY_TIMEOUT);
    });

    it("should instantiate with NOT_FOUND error code", (): void =>
    {
        const error = new ServerError(ServerError.NOT_FOUND, "Not found");

        expect(error.code).toBe(ServerError.NOT_FOUND);
        expect(error.message).toBe("Not found");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error codes", (): void =>
    {
        const error = new ServerError("UNKNOWN_ERROR", "Unknown error");

        expect(error.code).toBe("UNKNOWN_ERROR");
        expect(error.message).toBe("Unknown error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(logger.warn).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR");
    });

    it("should log a warning if an unknown error code is used", (): void =>
    {
        const error = new ServerError("UNKNOWN_ERROR", "Unknown error");

        expect(logger.warn).toHaveBeenCalledWith("Unknown error status code UNKNOWN_ERROR");

        expect(error.code).toBe("UNKNOWN_ERROR");
        expect(error.message).toBe("Unknown error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });
});
