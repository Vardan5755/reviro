import { ServerError } from "@errors/ServerError";
import { IOrderFilesInfo } from "@modules/fulfillment-service/services/order/io/IOrder";
import { FileUtils } from "@utils/image/FileUtils";
import { IDirectoryTypes, IFilePath } from "@utils/image/io/IFileUtils";
import archiver, { Archiver, ArchiverError } from "archiver";
import fs, { WriteStream } from "fs";
import fsExtra from "fs-extra";
import fsp from "fs/promises";
import path from "path";
import QRCode, { QRCodeToFileOptions } from "qrcode";
import sharp, {Metadata, Sharp} from "sharp";
import {PDFDocument, PDFImage, PDFPage} from "pdf-lib";

/**
 * Utility class for QR code generation.
 */
export class QrUtils
{
    /**
     * File directory
     * @private
     */
    private static readonly FILE_DIRECTORY: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public");

    /**
     * Generates a QR code and saves it to the specified path.
     *
     * @param outputDir - The directory to save the QR code image.
     * @param fileName - The name of the QR code image file.
     * @param qrContent - The content to encode in the QR code.
     * @param options - Options for QR code generation (e.g., margin).
     * @throws {ServerError} If an error occurs while generating the QR code.
     */
    public static async generateQRCode(outputDir: string, fileName: string, qrContent: string, options: QRCodeToFileOptions = { margin: 1 })
    {
        try
        {
            await fsExtra.ensureDir(outputDir);
            await QRCode.toFile(`${outputDir}/${fileName}`, qrContent, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error generating QR code: ${error.message}`);
        }
    }

    /**
     * Generates a QR code for the given URL.
     *
     * @param url - The URL to generate the QR code for.
     * @param orderId - The order ID.
     * @param itemName - The name of the item.
     * @param batchNumber - The batch number.
     * @param templatePath - The path to the template file.
     * @returns The path to the generated QR code.
     */
    public static async generateQRCodeForURL(
        url: string,
        orderId: string,
        itemName: string,
        batchNumber: number,
        templatePath: string
    ): Promise<IFilePath>
    {
        try
        {
            const batchFolder: string = path.resolve(
                `${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`,
                `order-${orderId}`,
                `${itemName}`
            );
            await fsp.mkdir(batchFolder, { recursive: true });

            const qrPath: string = path.join(batchFolder, `batch-${batchNumber}.png`);
            const templateDest: string = path.join(batchFolder, "template.pdf");

            await QRCode.toFile(qrPath, url, {
                type: 'png',
                scale: 15,
                margin: 1
            });

            await QrUtils.convertPngToPdf(`${QrUtils.FILE_DIRECTORY}${templatePath}`, templateDest);

            return {
                absolutePath: qrPath,
                relativePath: `/uploads/qr-codes/temp-zips/order-${orderId}/${itemName}/batch-${batchNumber}.png`
            };
        }
        catch (error)
        {
            console.error("QR Generation Error:", error);
            throw new ServerError(ServerError.INTERNAL, `Error generating QR code: ${error.message}`);
        }
    }


    /**
     * Build zip archive
     *
     * @param orderId Order ID
     * @returns Zip file path
     */
    public static async buildOrderZipArchive(orderId: string): Promise<string>
    {
        const orderDir: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`);
        const zipPath: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes`, `order-${orderId}.zip`);

        const exists: boolean = await fsp.stat(orderDir).then((): boolean => true).catch((): boolean => false);

        if (!exists)
        {
            throw new ServerError(ServerError.INTERNAL, `Directory does not exist: ${orderDir}`);
        }

        try
        {
            await new Promise<void>((resolve, reject) =>
            {
                const output: WriteStream = fs.createWriteStream(zipPath);
                const archive: Archiver = archiver("zip", { zlib: { level: 9 } });

                output.on("close", (): void => resolve());
                archive.on("error", (err: ArchiverError): void => reject(err));

                archive.pipe(output);
                archive.directory(orderDir, `order-${orderId}`);
                archive.finalize();
            });

            return `/uploads/qr-codes/order-${orderId}.zip`;
        }
        catch (error)
        {
            throw new Error(`Failed to create ZIP archive: ${error.message}`);
        }
    }

    /**
     * Build item zip
     *
     * @param orderId Order ID
     * @param itemId Item ID
     * @returns Zip file path
     */
    public static async buildItemZip(orderId: string, itemId: string): Promise<string>
    {
        const itemDir: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`, `item-${itemId}`);
        const zipPath: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`, `item-${itemId}.zip`);

        const exists: boolean = await fsp.stat(itemDir).then((): boolean => true).catch((): boolean => false);

        if (!exists)
        {
            throw new ServerError(ServerError.INTERNAL, `Item folder not found: ${itemDir}`);
        }

        await new Promise<void>((resolve, reject) =>
        {
            const output = fs.createWriteStream(zipPath);
            const archive = archiver("zip", { zlib: { level: 9 } });

            output.on("close", () => resolve());
            archive.on("error", err => reject(err));

            archive.pipe(output);
            archive.directory(itemDir, `item-${itemId}`);
            archive.finalize();
        });

        return zipPath;
    }

    /**
     * Delete item files
     *
     * @param orderId Order ID
     * @param itemId Item ID
     */
    public static async deleteItemFiles(orderId: string, itemId: string): Promise<void>
    {
        try
        {
            const itemFolder: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`, `item-${itemId}`);
            const itemZip: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`, `item-${itemId}.zip`);

            await fsp.rm(itemFolder, { recursive: true, force: true });
            await fsp.rm(itemZip, { force: true });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete item files: ${error.message}`);
        }
    }

    /**
     * Delete order files
     *
     * @param orderId Order ID
     */
    public static async deleteOrderFiles(orderId: string): Promise<void>
    {
        try
        {
            const orderFolder: string = path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes/temp-zips`, `order-${orderId}`);

            await fsp.rm(orderFolder, { recursive: true, force: true });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete order files: ${error.message}`);
        }
    }

    /**
     * Get order zip path
     *
     * @param orderId Order ID
     * @returns Zip file path
     */
    public static getOrderZipInfo(orderId: string): IOrderFilesInfo
    {
        return {
            files_path: path.resolve(`${QrUtils.FILE_DIRECTORY}/uploads/qr-codes`, `order-${orderId}.zip`),
            file_name: `order-${orderId}.zip`
        };
    }

    /**
     * Converts a PNG image to a high-quality PDF using pdf-lib.
     *
     * @param pngPath - The path to the PNG image.
     * @param pdfPath - The destination path for the generated PDF.
     */
    private static convertPngToPdf = async (pngPath: string, pdfPath: string): Promise<void> =>
    {
        try
        {
            const upscaleSize = 1500;

            const image: Sharp = sharp(pngPath)
                .resize({ width: upscaleSize, height: upscaleSize, fit: 'contain', withoutEnlargement: false })
                .png({ quality: 100 });

            const imageBuffer: Buffer = await image.toBuffer();
            const imageMetadata: Metadata = await sharp(imageBuffer).metadata();

            console.log(`📐 Embedding image at: ${imageMetadata.width} x ${imageMetadata.height}`);

            const pdfDoc: PDFDocument = await PDFDocument.create();
            const pngImage: PDFImage = await pdfDoc.embedPng(imageBuffer);

            const page: PDFPage = pdfDoc.addPage([imageMetadata.width!, imageMetadata.height!]);

            page.drawImage(pngImage, {
                x: 0,
                y: 0,
                width: imageMetadata.width!,
                height: imageMetadata.height!
            });

            const pdfBytes: Uint8Array = await pdfDoc.save();
            fs.writeFileSync(pdfPath, pdfBytes);

            console.log(`✅ PDF saved at: ${pdfPath}`);
        }
        catch (error)
        {
            throw new Error(`Failed to convert PNG to PDF: ${error.message}`);
        }
    };

}
