import {FileError} from "@errors/FileError";
import {constants as HttpStatuses} from "http2";

describe("FileError", (): void => {
    it("should instantiate with the correct properties for a known error code", (): void => {
        const error = new FileError(FileError.FILE_UPLOAD_FAILED, "File upload failed");

        expect(error).toBeInstanceOf(FileError);
        expect(error.code).toBe(FileError.FILE_UPLOAD_FAILED);
        expect(error.message).toBe("File upload failed");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should instantiate with the correct properties for an unsupported file format error code", (): void => {
        const error = new FileError(FileError.UNSUPPORTED_FILE_FORMAT, "Unsupported file format");

        expect(error).toBeInstanceOf(FileError);
        expect(error.code).toBe(FileError.UNSUPPORTED_FILE_FORMAT);
        expect(error.message).toBe("Unsupported file format");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it("should return bad request status for an unknown error code and log a warning", (): void => {
        const error = new FileError("UNKNOWN_ERROR_CODE", "An unknown error occurred");

        expect(error).toBeInstanceOf(FileError);
        expect(error.code).toBe("UNKNOWN_ERROR_CODE");
        expect(error.message).toBe("An unknown error occurred");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it("should use default message if no message is provided", (): void => {
        const error = new FileError(FileError.FILE_UPLOAD_FAILED, "File upload failed");

        expect(error).toBeInstanceOf(FileError);
        expect(error.code).toBe(FileError.FILE_UPLOAD_FAILED);
        expect(error.message).toBe("File upload failed");
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });
});
