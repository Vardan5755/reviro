import {FileUtils} from "@utils/image/FileUtils";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import {FileError} from "@errors/FileError";
import {ServerError} from "@errors/ServerError";
import {IDirectoryTypes} from "@utils/image/io/IFileUtils";
import multer, {Multer} from "multer";
import {ValidationError} from "@errors/ValidationError";

jest.mock("fs", () => {
    const actualFs = jest.requireActual("fs");
    return {
        ...actualFs,
        promises: {
            ...actualFs.promises,
            unlink: jest.fn(),
        },
        existsSync: jest.fn(),
    };
});
jest.mock("sharp");
jest.mock("multer");
jest.mock("path");
jest.mock("timers/promises", () => ({
    setTimeout: jest.fn(() => Promise.resolve()),
}));
jest.mock("@utils/logger/Log", () => ({
    createLogger: () => ({
        info: jest.fn(),
        warn: jest.fn()
    })
}));

const mockUnlink = jest.fn();
(fs.promises as any).unlink = mockUnlink;

describe("FileUtils", (): void => {

    afterEach((): void => {
        jest.restoreAllMocks();
    });

    describe("resolveExternalPath", (): void => {
        it("should resolve using project root in development", (): void => {
            process.env.NODE_ENV = "development";
            const spy = jest.spyOn(FileUtils, "resolvePathFromProjectRoot").mockReturnValue("/resolved/path");
            const result: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "uploads");
            expect(spy).toHaveBeenCalled();
            expect(result).toBe(path.resolve("/resolved/path", "uploads"));
        });

        it("should throw FileError if path.resolve fails", (): void => {
            process.env.NODE_ENV = "production";
            jest.spyOn(path, "resolve").mockImplementationOnce((): never => {
                throw new Error("fail");
            });

            expect((): string => FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "uploads")).toThrow(FileError);
        });
    });

    describe("FileUtils.setupFileStorage", (): void => {
        const originalDateNow = Date.now;

        beforeEach((): void => {
            jest.resetAllMocks();
            global.Date.now = jest.fn((): number => 1234567890);
        });

        afterAll((): void => {
            global.Date.now = originalDateNow;
        });

        it("should configure multer with diskStorage and custom filename", (): void => {
            const diskStorageMock = jest.fn().mockImplementation((config: any): any => config);
            (multer.diskStorage as jest.Mock).mockImplementation(diskStorageMock);

            const multerMock = jest.fn();
            (multer as unknown as jest.Mock).mockImplementation(() => multerMock);

            const storage: Multer = FileUtils.setupFileStorage();

            expect(multer.diskStorage).toHaveBeenCalledTimes(1);

            const diskStorageConfig: any = (multer.diskStorage as jest.Mock).mock.calls[0][0];
            expect(diskStorageConfig.destination).toBe(FileUtils["FILE_DIRECTORY"]);
            expect(typeof diskStorageConfig.filename).toBe("function");

            const reqMock: any = {body: {}};
            const fileMock = {fieldname: "testfield", originalname: "photo.png"};
            const cbMock = jest.fn();

            jest.spyOn(path, "extname").mockReturnValue(".png");

            diskStorageConfig.filename(reqMock, fileMock as any, cbMock);

            expect(reqMock.body.files).toBeDefined();
            expect(reqMock.body.files.testfield).toMatch(/^\/uploads\/1234567890-\d+\.png$/);

            expect(cbMock).toHaveBeenCalledWith(null, expect.stringMatching(/1234567890-\d+\.png/));

            expect(storage).toBe(multerMock);
        });

        it("should call fileFilter and accept allowed mime types", (): void => {
            const diskStorageMock = jest.fn().mockImplementation((config: any): any => config);
            (multer.diskStorage as jest.Mock).mockImplementation(diskStorageMock);

            (multer as unknown as jest.Mock).mockImplementation((opts: any): string => {
                const fileFilter = opts.fileFilter;

                const cb = jest.fn();

                const allowedFile = {mimetype: "image/png"} as any;

                fileFilter({} as any, allowedFile, cb);
                expect(cb).toHaveBeenCalledWith(null, true);

                const disallowedFile = {mimetype: "application/exe"} as any;
                const cb2 = jest.fn();

                fileFilter({} as any, disallowedFile, cb2);
                expect(cb2.mock.calls[0][0]).toBeInstanceOf(ValidationError);

                return "multerInstance";
            });

            const storage: Multer = FileUtils.setupFileStorage();

            expect(storage).toBe("multerInstance");
        });
    });

    describe("waitForFile", (): void => {
        beforeEach((): void => {
            jest.useFakeTimers();
        });

        afterEach((): void => {
            jest.useRealTimers();
            jest.resetAllMocks();
        });

        it("resolves immediately if file exists", async (): Promise<void> => {
            (fs.existsSync as jest.Mock).mockReturnValue(true);

            await expect(FileUtils.waitForFile("/some/path")).resolves.toBeUndefined();
            expect(fs.existsSync).toHaveBeenCalledWith("/some/path");
        });

        it("throws if file does not appear within timeout", async (): Promise<void> => {
            (fs.existsSync as jest.Mock).mockReturnValue(false);

            let fakeNow: number = 0;
            jest.spyOn(global.Date, "now").mockImplementation((): number => fakeNow);

            const waitPromise = FileUtils.waitForFile("/some/missing/path", 3000, 1000);

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            await expect(waitPromise).rejects.toThrow(
                'Timeout: File "/some/missing/path" did not appear within 3000ms'
            );
        });

        it("resolves after waiting when file appears", async (): Promise<void> => {
            let callCount: number = 0;

            (fs.existsSync as jest.Mock).mockImplementation((): boolean => {
                callCount++;
                return callCount === 3;
            });

            let fakeNow: number = 0;
            jest.spyOn(global.Date, "now").mockImplementation((): number => fakeNow);

            const waitPromise: Promise<void> = FileUtils.waitForFile("/some/path", 10000, 1000);

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            fakeNow += 1000;
            jest.advanceTimersByTime(1000);
            await Promise.resolve();

            await expect(waitPromise).resolves.toBeUndefined();
        });
    });

    describe("resolvePathFromProjectRoot", (): void => {

        it("should throw FileError if path.resolve fails", (): void => {
            jest.spyOn(path, "resolve").mockImplementationOnce((): never => {
                throw new Error("fail");
            });

            expect((): string => FileUtils.resolvePathFromProjectRoot("abc")).toThrow(FileError);
        });
    });

    describe("deleteImage", (): void => {
        beforeAll((): void => {
            Object.defineProperty(FileUtils, "FILE_DIRECTORY", {
                value: "/some/uploads/path",
                writable: false,
            });
        });

        it("should do nothing if imagePath is empty", async (): Promise<void> => {
            await expect(FileUtils.deleteImage("")).resolves.toBeUndefined();
        });

        it("should delete the file if it exists", async (): Promise<void> => {
            (fs.existsSync as jest.Mock).mockReturnValue(true);
            mockUnlink.mockResolvedValue(undefined);

            await expect(FileUtils.deleteImage("image.jpg")).resolves.toBeUndefined();

            const expectedPath = path.join("/some", "image.jpg");
            expect(mockUnlink).toHaveBeenCalledWith(expectedPath);
        });

        it("should throw ServerError on fs error", async (): Promise<void> => {
            (fs.existsSync as jest.Mock).mockReturnValue(true);
            mockUnlink.mockRejectedValue(new Error("fail"));

            await expect(FileUtils.deleteImage("image.jpg")).rejects.toThrow(ServerError);
        });
    });

    describe("compressImage", (): void => {
        it("should compress image", async (): Promise<void> => {
            const toBufferMock = jest.fn().mockResolvedValue(Buffer.from("compressed"));
            (sharp as unknown as jest.Mock).mockReturnValue({
                resize: () => ({
                    png: () => ({
                        toBuffer: toBufferMock
                    })
                })
            });

            const result: Buffer = await FileUtils.compressImage(Buffer.from("input").toString("base64"));
            expect(result).toEqual(Buffer.from("compressed"));
        });

        it("should throw ServerError on compression error", async (): Promise<void> => {
            (sharp as unknown as jest.Mock).mockImplementation((): never => {
                throw new Error("compress failed");
            });

            await expect(FileUtils.compressImage("abc")).rejects.toThrow(ServerError);
        });
    });
});
