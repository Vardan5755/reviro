import { EmailProviderError } from "@errors/EmailProviderError";
import { constants as HttpStatuses } from "http2";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { AuthorizationError } from "@errors/AuthorizationError";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("EmailProviderError", (): void =>
{
    let loggerMock: jest.Mocked<pino.Logger>;

    beforeEach((): void =>
    {
        loggerMock = createLogger() as jest.Mocked<pino.Logger>;
    });

    it("should create an instance of EmailProviderError with correct properties", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, "Provider not supported");

        expect(error).toBeInstanceOf(EmailProviderError);
        expect(error.code).toBe(EmailProviderError.NOT_SUPPORTED_PROVIDER);
        expect(error.message).toBe("Provider not supported");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should return correct status for ALL_PROVIDERS_FAILED error code", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.ALL_PROVIDERS_FAILED, "All providers failed");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return correct status for FAILED_TO_SEND_EMAIL error code", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, "Failed to send email");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error code and log a warning", (): void =>
    {
        const unknownErrorCode = "UNKNOWN_CODE";

        const error = new AuthorizationError(unknownErrorCode, "Unknown error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(loggerMock.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownErrorCode}`);
    });

    it("should have correct status for NOT_SUPPORTED_PROVIDER", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.NOT_SUPPORTED_PROVIDER, "Not supported provider");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_NOT_FOUND);
    });

    it("should have correct status for ALL_PROVIDERS_FAILED", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.ALL_PROVIDERS_FAILED, "All providers failed");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return HTTP_STATUS_BAD_REQUEST for unknown error code and log a warning", (): void =>
    {
        const unknownErrorCode = "UNKNOWN_CODE";

        const error = new EmailProviderError(unknownErrorCode, "Unknown error");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);

        expect(loggerMock.warn).toHaveBeenCalledWith(`Unknown error status code ${unknownErrorCode}`);
    });

    it("should have correct status for FAILED_TO_SEND_EMAIL", (): void =>
    {
        const error = new EmailProviderError(EmailProviderError.FAILED_TO_SEND_EMAIL, "Failed to send email");

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });
});
