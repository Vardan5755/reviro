import { StripeError } from "@errors/StripeError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));


describe("StripeError", ():void => {
    let loggerMock: jest.Mocked<pino.Logger>;

    beforeAll(():void => {
        loggerMock = createLogger(module) as jest.Mocked<pino.Logger>;
    });

    it("should initialize with the correct code, message, and status for WRONG_PAGINATION_PARAM", ():void => {
        const error = new StripeError(StripeError.WRONG_PAGINATION_PARAM, "Invalid pagination parameters");

        expect(error.code).toBe(StripeError.WRONG_PAGINATION_PARAM);
        expect(error.message).toBe("Invalid pagination parameters");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should initialize with the correct code, message, and status for PAGE_NOT_FOUND", ():void => {
        const error = new StripeError(StripeError.PAGE_NOT_FOUND, "Page not found");

        expect(error.code).toBe(StripeError.PAGE_NOT_FOUND);
        expect(error.message).toBe("Page not found");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should initialize with the correct code, message, and status for FETCH_ERROR", ():void => {
        const error = new StripeError(StripeError.FETCH_ERROR, "Error fetching data");

        expect(error.code).toBe(StripeError.FETCH_ERROR);
        expect(error.message).toBe("Error fetching data");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should default to HTTP_STATUS_BAD_REQUEST and log a warning for unknown error codes", ():void => {
        const unknownCode = "UNKNOWN_CODE";
        const error = new StripeError(unknownCode, "Unknown error");

        expect(error.code).toBe(unknownCode);
        expect(error.message).toBe("Unknown error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(loggerMock.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownCode}`);
    });
});