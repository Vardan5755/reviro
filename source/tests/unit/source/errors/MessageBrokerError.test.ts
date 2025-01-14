import { MessageBrokerError } from "@errors/MessageBrokerError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("MessageBrokerError", ():void => {
    const mockLogger = createLogger(module);

    afterEach(():void => {
        jest.clearAllMocks();
    });

    it("should instantiate with the correct properties for a known error code", ():void => {
        const error = new MessageBrokerError(
            MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED,
            "Failed to publish to exchange"
        );

        expect(error).toBeInstanceOf(MessageBrokerError);
        expect(error.code).toBe(MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED);
        expect(error.message).toBe("Failed to publish to exchange");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should instantiate with a default empty message if no message is provided", ():void => {
        const error = new MessageBrokerError(MessageBrokerError.PUBLISH_TO_QUEUE_FAILED);

        expect(error.message).toBe("");
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error codes and log a warning", ():void => {
        const unknownCode = "UNKNOWN_CODE";
        const error = new MessageBrokerError(unknownCode);

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(mockLogger.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownCode}`);
    });

    it("should correctly set status code based on the error code", ():void => {
        const error = new MessageBrokerError(MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED);

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });
});
