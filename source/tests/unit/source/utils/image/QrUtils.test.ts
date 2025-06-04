import fsp from "fs/promises";
import {QrUtils} from "@utils/image/QrUtils";
import {ServerError} from "@errors/ServerError";
import QRCode from "qrcode";
import {IOrderFilesInfo} from "@modules/fulfillment-service/services/order/io/IOrder";
import fs from "fs";
import archiver from "archiver";
import fsExtra from "fs-extra";

jest.mock("fs");
jest.mock("fs/promises");
jest.mock("qrcode");
jest.mock("archiver");
jest.mock("fs-extra");

describe("QrUtils", (): void => {
    const orderId = "123";
    const itemId = "456";
    const itemName = "item1";
    const batchNumber = 789;
    const templatePath = "/template.pdf";
    const url = "http://example.com";

    describe("generateQRCodeForURL", (): void => {
        it("should generate a QR code and copy the template", async (): Promise<void> => {

            QRCode.toFile = jest.fn().mockResolvedValueOnce(undefined);
            fsp.mkdir = jest.fn().mockResolvedValueOnce(undefined);
            fsp.copyFile = jest.fn().mockResolvedValueOnce(undefined);

            await QrUtils.generateQRCodeForURL(url, orderId, itemName, batchNumber, templatePath);

            expect(fsp.mkdir).toHaveBeenCalledWith(expect.any(String), {recursive: true});
            expect(QRCode.toFile).toHaveBeenCalledWith(expect.any(String), url);
            expect(fsp.copyFile).toHaveBeenCalledWith(expect.any(String), expect.any(String));
        });

        it("should throw a ServerError if an error occurs", async (): Promise<void> => {
            QRCode.toFile = jest.fn().mockRejectedValueOnce(new Error("QRCode error"));

            await expect(QrUtils.generateQRCodeForURL(url, orderId, itemName, batchNumber, templatePath))
                .rejects
                .toThrow(ServerError);
        });
    });

    describe("buildOrderZipArchive", (): void => {
        it("should throw a ServerError if the directory does not exist", async (): Promise<void> => {
            fsp.stat = jest.fn().mockRejectedValueOnce(new Error("Directory not found"));

            await expect(QrUtils.buildOrderZipArchive(orderId))
                .rejects
                .toThrow(ServerError);
        });

        it("should throw an error if archive emits error", async (): Promise<void> => {
            const mockWriteStream = {
                on: jest.fn(),
            };

            const mockArchive = {
                pipe: jest.fn(),
                directory: jest.fn(),
                finalize: jest.fn(),
                on: jest.fn().mockImplementation((event: any, callback: any): void => {
                    if (event === "error") {
                        callback(new Error("archive error"));
                    }
                }),
            };

            fsp.stat = jest.fn().mockResolvedValueOnce({} as any);
            (fs.createWriteStream as jest.Mock).mockReturnValue(mockWriteStream);
            (archiver as unknown as jest.Mock).mockReturnValue(mockArchive);

            await expect(QrUtils.buildOrderZipArchive(orderId)).rejects.toThrow("Failed to create ZIP archive: archive error");
        });

        it("should create a ZIP archive and return the file path", async (): Promise<void> => {
            const mockWriteStream = {
                on: jest.fn().mockImplementation((event: any, callback: any) => {
                    if (event === "close") {
                        callback();
                    }
                    return mockWriteStream;
                }),
            };

            const mockArchive = {
                pipe: jest.fn(),
                directory: jest.fn(),
                finalize: jest.fn(),
                on: jest.fn(),
            };

            fsp.stat = jest.fn().mockResolvedValueOnce({} as any);

            (fs.createWriteStream as jest.Mock).mockReturnValue(mockWriteStream);

            (archiver as unknown as jest.Mock).mockReturnValue(mockArchive);

            const result: string = await QrUtils.buildOrderZipArchive(orderId);

            expect(fs.createWriteStream).toHaveBeenCalled();
            expect(archiver).toHaveBeenCalledWith("zip", {zlib: {level: 9}});
            expect(mockArchive.pipe).toHaveBeenCalledWith(mockWriteStream);
            expect(mockArchive.directory).toHaveBeenCalledWith(expect.any(String), `order-${orderId}`);
            expect(mockArchive.finalize).toHaveBeenCalled();
            expect(result).toEqual(`/uploads/qr-codes/order-${orderId}.zip`);
        });
    });

    describe("buildItemZip", (): void => {

        it("should throw a ServerError if the item folder does not exist", async (): Promise<void> => {
            fsp.stat = jest.fn().mockRejectedValueOnce(new Error("Item folder not found"));

            await expect(QrUtils.buildItemZip(orderId, itemId))
                .rejects
                .toThrow(ServerError);
        });

        it("should throw a ServerError if archive fails", async (): Promise<void> => {
            const mockWriteStream = {
                on: jest.fn(),
            };

            const mockArchive = {
                pipe: jest.fn(),
                directory: jest.fn(),
                finalize: jest.fn(),
                on: jest.fn().mockImplementation((event: any, callback: any): void => {
                    if (event === "error") {
                        callback(new Error("Archive failure"));
                    }
                }),
            };

            fsp.stat = jest.fn().mockResolvedValueOnce({} as any);
            (fs.createWriteStream as jest.Mock).mockReturnValue(mockWriteStream);
            (archiver as unknown as jest.Mock).mockReturnValue(mockArchive);

            await expect(QrUtils.buildItemZip(orderId, itemId)).rejects.toThrow("Archive failure");
        });

        it("should create a ZIP archive for item and return the zip path", async (): Promise<void> => {
            const mockWriteStream = {
                on: jest.fn().mockImplementation((event: any, cb: any) => {
                    if (event === "close") {
                        cb();
                    }
                    return mockWriteStream;
                }),
            };

            const mockArchive = {
                pipe: jest.fn(),
                directory: jest.fn(),
                finalize: jest.fn(),
                on: jest.fn(),
            };

            fsp.stat = jest.fn().mockResolvedValueOnce({} as any);
            (fs.createWriteStream as jest.Mock).mockReturnValue(mockWriteStream);
            (archiver as unknown as jest.Mock).mockReturnValue(mockArchive);

            const result: string = await QrUtils.buildItemZip(orderId, itemId);

            expect(fs.createWriteStream).toHaveBeenCalled();
            expect(archiver).toHaveBeenCalledWith("zip", {zlib: {level: 9}});
            expect(mockArchive.pipe).toHaveBeenCalledWith(mockWriteStream);
            expect(mockArchive.directory).toHaveBeenCalledWith(expect.any(String), `item-${itemId}`);
            expect(mockArchive.finalize).toHaveBeenCalled();
            expect(result).toContain(`item-${itemId}.zip`);
        });
    });

    describe("generateQRCode", () => {
        const outputDir = "/some/output/dir";
        const fileName = "test.png";
        const qrContent = "http://example.com";
        const options = {margin: 1};

        it("should throw ServerError if QR code generation fails", async () => {
            const error = new Error("QR generation failed");

            (fsExtra.ensureDir as jest.Mock).mockResolvedValueOnce(undefined);
            (QRCode.toFile as jest.Mock).mockRejectedValueOnce(error);

            await expect(
                QrUtils.generateQRCode(outputDir, fileName, qrContent, options)
            ).rejects.toThrow(`Error generating QR code: ${error.message}`);
        });


        it("should create the directory and generate QR code", async () => {
            (fsExtra.ensureDir as jest.Mock).mockResolvedValueOnce(undefined);
            (QRCode.toFile as jest.Mock).mockResolvedValueOnce(undefined);

            await QrUtils.generateQRCode(outputDir, fileName, qrContent, options);

            expect(fsExtra.ensureDir).toHaveBeenCalledWith(outputDir);
            expect(QRCode.toFile).toHaveBeenCalledWith(`${outputDir}/${fileName}`, qrContent, options);
        });
    });


    describe("deleteItemFiles", (): void => {
        it("should delete the item files", async (): Promise<void> => {

            fsp.rm = jest.fn().mockResolvedValueOnce(undefined);

            await QrUtils.deleteItemFiles(orderId, itemId);

            expect(fsp.rm).toHaveBeenCalledWith(expect.any(String), {recursive: true, force: true});
            expect(fsp.rm).toHaveBeenCalledWith(expect.any(String), {force: true});
        });

        it("should throw a ServerError if file deletion fails", async (): Promise<void> => {
            fsp.rm = jest.fn().mockRejectedValueOnce(new Error("Failed to delete item"));

            await expect(QrUtils.deleteItemFiles(orderId, itemId))
                .rejects
                .toThrow(ServerError);
        });
    });

    describe("deleteOrderFiles", (): void => {
        it("should delete the order files", async (): Promise<void> => {

            fsp.rm = jest.fn().mockResolvedValueOnce(undefined);

            await QrUtils.deleteOrderFiles(orderId);

            expect(fsp.rm).toHaveBeenCalledWith(expect.any(String), {recursive: true, force: true});
        });

        it("should throw a ServerError if file deletion fails", async (): Promise<void> => {
            fsp.rm = jest.fn().mockRejectedValueOnce(new Error("Failed to delete order"));

            await expect(QrUtils.deleteOrderFiles(orderId))
                .rejects
                .toThrow(ServerError);
        });
    });

    describe("getOrderZipInfo", (): void => {
        it("should return the order zip info", (): void => {
            const result: IOrderFilesInfo = QrUtils.getOrderZipInfo(orderId);

            expect(result).toEqual({
                files_path: expect.any(String),
                file_name: `order-${orderId}.zip`,
            });
        });
    });
});