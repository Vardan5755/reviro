import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IDirectoryTypes, ImageEntity } from "@utils/image/io/IFileUtils";
import { Request } from "express";
import fs from "fs";
import multer, { FileFilterCallback, Multer, StorageEngine } from "multer";
import process from "node:process";
import path from "path";
import sharp from "sharp";
import { FileError } from "@errors/FileError";
import { Constants } from "@common/io/Constants";
import { setTimeout } from "timers/promises";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";

const logger: pino.Logger = createLogger(module);

/**
 * File helper class
 */
export class FileUtils
{
    /**
     * Directory types
     * @private
     */
    private static readonly directoryTypes: Record<string, string> = {
        [IDirectoryTypes.MOUNTED]: process.env.MOUNTED_STORAGE_PATH_ROOT || "/",
        [IDirectoryTypes.ASSETS]: process.env.ASSETS_PATH_ROOT || "/"
    };

    /**
     * File directory
     * @private
     */
    private static readonly FILE_DIRECTORY: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public/uploads");

    /**
     * Resolves a file path relative to the mounted shared storage.
     *
     * @param directoryType Type of directory to resolve
     * @param relativePath Sub path inside the mounted directory
     * @returns Absolute path to the file or directory
     */
    public static resolveExternalPath(directoryType: IDirectoryTypes = IDirectoryTypes.MOUNTED, relativePath: string = ""): string
    {
        try
        {
            const directoryPath: string =
                process.env.NODE_ENV === Constants.ENVIRONMENTS.DEVELOPMENT
                    ? FileUtils.resolvePathFromProjectRoot()
                    : FileUtils.directoryTypes[directoryType];

            return path.resolve(directoryPath, relativePath);
        }
        catch (error)
        {
            throw new FileError(FileError.UNSUPPORTED_FILE_FORMAT, `Error resolving external path: ${error.message}`);
        }
    }

    /**
     * Resolves a file path relative to the project root.
     *
     * @param relativePath Sub path inside the project root
     * @returns Absolute path to the file or directory
     */
    public static resolvePathFromProjectRoot(relativePath: string = ""): string
    {
        try
        {
            return path.resolve(process.cwd(), relativePath);
        }
        catch (error)
        {
            throw new FileError(FileError.UNSUPPORTED_FILE_FORMAT, `Error resolving path from project root: ${error.message}`);
        }
    }

    /**
     * Save base64 file
     *
     * @param base64String Base64 file string
     * @param folder Folder to save the file
     * @returns File path
     */
    public static async saveBase64Image(base64String: string, folder: string = FileUtils.FILE_DIRECTORY): Promise<string>
    {
        const matches: RegExpMatchArray = base64String.match(/^data:(.+);base64,(.+)$/);

        if (!matches || matches.length !== 3)
        {
            throw new ValidationError(ValidationError.INPUT, "Invalid Base64 file format");
        }

        try
        {
            const imageBuffer: Buffer = Buffer.from(matches[2], "base64");
            const mimeType: string = matches[1].split("/")[1];
            const fileName: string = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${mimeType}`;
            const filePath: string = path.join(folder, fileName);

            fs.mkdirSync(folder, { recursive: true });

            await fs.promises.writeFile(filePath, imageBuffer);

            return `/uploads/${fileName}`;
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error saving file ${error.message}`);
        }
    }

    /**
     * Save entity images
     *
     * @param entity Entity to save images
     * @param imageFolder Folder to save the images
     */
    public static async saveEntityImages(entity: ImageEntity | ImageEntity[], imageFolder: string = FileUtils.FILE_DIRECTORY): Promise<void>
    {
        const processEntity: (entity: ImageEntity) => Promise<void> = async (entity: ImageEntity): Promise<void> =>
        {
            if (entity.file && typeof entity.file === "string")
            {
                entity.file = await FileUtils.saveBase64Image(entity.file);
            }

            await Promise.all(
                Object.values(entity)
                    .filter((value: any): value is ImageEntity | ImageEntity[] => typeof value === "object")
                    .map((value: ImageEntity | ImageEntity[]): Promise<void> => FileUtils.saveEntityImages(value, imageFolder))
            );
        };

        if (Array.isArray(entity))
        {
            await Promise.all(entity.map((item: ImageEntity): Promise<void> => processEntity(item)));
        }
        else
        {
            await processEntity(entity);
        }
    }

    /**
     * Update file
     *
     * @param oldImagePath Old file path
     * @param newBase64Image New base64 file
     * @param folder Folder to save the file
     * @returns New file path
     */
    public static async updateImage(oldImagePath: string | undefined, newBase64Image: string | undefined, folder: string = FileUtils.FILE_DIRECTORY): Promise<string | undefined>
    {
        if (oldImagePath)
        {
            await FileUtils.deleteImage(oldImagePath);
        }

        if (newBase64Image)
        {
            return FileUtils.saveBase64Image(newBase64Image, folder);
        }

        return undefined;
    }

    /**
     * Delete file
     *
     * @param imagePath File path to delete
     * @param folder Folder to delete the file
     */
    public static async deleteImage(imagePath: string, folder: string = FileUtils.FILE_DIRECTORY): Promise<void>
    {
        try
        {
            if (!imagePath)
            {
                return;
            }

            const absolutePath: string = path.join(folder.replace("/uploads", ""), imagePath);

            if (fs.existsSync(absolutePath))
            {
                await fs.promises.unlink(absolutePath);
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete file at path ${imagePath} with error: ${error.message}`);
        }
    }

    /**
     * Compress file
     *
     * @param file File to compress
     * @param quality Quality of the file
     * @returns Compressed file
     */
    public static async compressImage(file: string, quality: number = 70): Promise<Buffer>
    {
        const imageBuffer: Buffer = Buffer.from(file, "base64");

        try
        {
            return await sharp(imageBuffer)
                .resize({ width: 500 })
                .png({ quality })
                .toBuffer();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error compressing file ${error.message}`);
        }
    }

    /**
     * Setup file directory
     *
     * @returns Multer instance
     */
    public static setupFileStorage(): Multer
    {
        const storage: StorageEngine = multer.diskStorage({
            destination: FileUtils.FILE_DIRECTORY,
            filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void): void =>
            {
                const uniqueFileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;

                if (!req.body.files)
                {
                    req.body.files = {};
                }

                req.body.files[file.fieldname] = `/uploads/${uniqueFileName}`;

                cb(null, uniqueFileName);
            }
        });

        return multer({
            storage,
            limits: { fileSize: 5 * 1024 * 1024 },
            fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void =>
            {
                const allowedMimes: string[] = [
                    "file/jpeg",
                    "file/jpg",
                    "file/png",
                    "image/jpeg",
                    "image/jpg",
                    "image/png",
                    "file/gif",
                    "application/pdf",
                    "text/plain",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                ];

                if (!allowedMimes.includes(file.mimetype))
                {
                    return cb(new ValidationError(ValidationError.INPUT, "Only files of type jpeg, png, gif, pdf, txt, doc, docx are allowed"));
                }

                cb(null, true);
            }
        });
    }

    /**
     * Waits until a file exists at the given path.
     * @param filePath - The path to the file
     * @param timeoutMs - Maximum time to wait (default: 10_000 ms)
     * @param intervalMs - Interval between checks (default: 1_000 ms)
     */
    public static async waitForFile(
        filePath: string,
        timeoutMs = 10_000,
        intervalMs = 1_000
    ): Promise<void>
    {
        const startTime: number = Date.now();

        while (true)
        {
            if (fs.existsSync(filePath))
            {
                return;
            }

            if (Date.now() - startTime > timeoutMs)
            {
                throw new FileError(FileError.GENERATION_FAILED, `Timeout: File "${filePath}" did not appear within ${timeoutMs}ms`);
            }

            logger.info(`Waiting ${intervalMs / 1000} seconds for file "${filePath}" to appear...`);
            await setTimeout(intervalMs);
        }
    }
}
