import {PuppeteerError} from "@errors/PuppeteerError";
import {constants as HttpStatuses} from "http2";

describe("PuppeteerError", (): void => {
    it("should initialize correctly with a known error code", (): void => {
        const error = new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, "PDF generation failed");

        expect(error.name).toBe("PuppeteerError");
        expect(error.code).toBe(PuppeteerError.PDF_GENERATION_FAILED);
        expect(error.message).toBe("PDF generation failed");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should initialize with a default message if none is provided", (): void => {
        const error = new PuppeteerError(PuppeteerError.SAVE_PDF_FAILED, "save pdf");

        expect(error.name).toBe("PuppeteerError");
        expect(error.code).toBe(PuppeteerError.SAVE_PDF_FAILED);
        expect(error.message).toBe("save pdf");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should assign HTTP_STATUS_BAD_REQUEST for an unknown error code", (): void => {
        const unknownCode = "UNKNOWN_ERROR_CODE";
        const error = new PuppeteerError(unknownCode, "Unknown error");

        expect(error.name).toBe("PuppeteerError");
        expect(error.code).toBe(unknownCode);
        expect(error.message).toBe("Unknown error");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });
});
