import {uploadFiles} from "@common/middleware/FileMiddleware";
import {FileUtils} from "@utils/image/FileUtils";
import {FileError} from "@errors/FileError";
import {createLogger} from "@utils/logger/Log";
import {Request, Response} from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/image/FileUtils");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("FileMiddleware", (): void => {
    const mockReq = {} as Request;
    const mockRes = {} as Response;
    const mockNext = jest.fn();

    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("should call next() on successful upload", (): void => {
        const uploadMock = jest.fn((_req: any, _res: any, callback: any): any => callback(null));
        (FileUtils.setupFileStorage as jest.Mock).mockReturnValue({any: () => uploadMock});

        uploadFiles(mockReq, mockRes, mockNext);

        expect(uploadMock).toHaveBeenCalledWith(mockReq, mockRes, expect.any(Function));
        expect(mockNext).toHaveBeenCalledWith();
    });

    it("should handle upload error and call next with FileError", (): void => {
        const uploadError = {message: "Upload failed", code: "LIMIT_FILE_SIZE"};
        const uploadMock = jest.fn((_req: any, _res: any, callback: any): any => callback(uploadError));
        (FileUtils.setupFileStorage as jest.Mock).mockReturnValue({any: () => uploadMock});

        uploadFiles(mockReq, mockRes, mockNext);

        expect(logger.error).toHaveBeenCalledWith("Error uploading files Upload failed");
        expect(mockNext).toHaveBeenCalledWith(expect.any(FileError));

        const errorPassed = (mockNext.mock.calls[0][0] as FileError);
        expect(errorPassed.message).toContain("Failed to upload files");
        expect(errorPassed.code).toBe(FileError.FILE_UPLOAD_FAILED);
    });
});
