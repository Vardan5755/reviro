import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { ImageEntity } from "@utils/image/io/IFileUtils";
import { Request } from "express";
import fs from "fs";
import multer, { FileFilterCallback, Multer, StorageEngine } from "multer";
import path from "path";
import sharp from "sharp";

/**
 * File helper class
 */
export class ImageUtils
{
    /**
     * Image directory
     * @private
     */
    private static readonly IMAGE_DIRECTORY: string = path.resolve(__dirname, "../../../public/images");

    /**
     * Save base64 image
     *
     * @param base64String Base64 image string
     * @param folder Folder to save the image
     * @returns Image path
     */
    public static async saveBase64Image(base64String: string, folder: string = ImageUtils.IMAGE_DIRECTORY): Promise<string>
    {
        const matches: RegExpMatchArray = base64String.match(/^data:(.+);base64,(.+)$/);

        if (!matches || matches.length !== 3)
        {
            throw new ValidationError(ValidationError.INPUT, "Invalid Base64 image format");
        }

        try
        {
            const imageBuffer: Buffer = Buffer.from(matches[2], "base64");
            const mimeType: string = matches[1].split("/")[1];
            const fileName: string = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${mimeType}`;
            const filePath: string = path.join(folder, fileName);

            fs.mkdirSync(folder, { recursive: true });

            await fs.promises.writeFile(filePath, imageBuffer);

            return `/images/${fileName}`;
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error saving image ${error.message}`);
        }
    }

    /**
     * Save entity images
     *
     * @param entity Entity to save images
     * @param imageFolder Folder to save the images
     */
    public static async saveEntityImages(entity: ImageEntity | ImageEntity[], imageFolder: string = ImageUtils.IMAGE_DIRECTORY): Promise<void>
    {
        const processEntity: (entity: ImageEntity) => Promise<void> = async (entity: ImageEntity): Promise<void> =>
        {
            if (entity.image && typeof entity.image === "string")
            {
                entity.image = await ImageUtils.saveBase64Image(entity.image);
            }

            await Promise.all(
                Object.values(entity)
                    .filter((value: any): value is ImageEntity | ImageEntity[] => typeof value === "object")
                    .map((value: ImageEntity | ImageEntity[]): Promise<void> => ImageUtils.saveEntityImages(value, imageFolder))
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
     * Update image
     *
     * @param oldImagePath Old image path
     * @param newBase64Image New base64 image
     * @param folder Folder to save the image
     * @returns New image path
     */
    public static async updateImage(oldImagePath: string | undefined, newBase64Image: string | undefined, folder: string = ImageUtils.IMAGE_DIRECTORY): Promise<string | undefined>
    {
        if (oldImagePath)
        {
            await ImageUtils.deleteImage(oldImagePath);
        }

        if (newBase64Image)
        {
            return ImageUtils.saveBase64Image(newBase64Image, folder);
        }

        return undefined;
    }

    /**
     * Delete image
     *
     * @param imagePath Image path to delete
     * @param folder Folder to delete the image
     */
    public static async deleteImage(imagePath: string, folder: string = ImageUtils.IMAGE_DIRECTORY): Promise<void>
    {
        try
        {
            if (!imagePath)
            {
                return;
            }

            const absolutePath: string = path.join(folder.replace("/images", ""), imagePath);

            if (fs.existsSync(absolutePath))
            {
                await fs.promises.unlink(absolutePath);
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete image at path ${imagePath} with error: ${error.message}`);
        }
    }

    /**
     * Compress image
     *
     * @param image Image to compress
     * @param quality Quality of the image
     * @returns Compressed image
     */
    public static async compressImage(image: string, quality: number = 70): Promise<Buffer>
    {
        const imageBuffer: Buffer = Buffer.from(image, "base64");

        try
        {
            return await sharp(imageBuffer)
                .resize({ width: 500 })
                .png({ quality })
                .toBuffer();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Error compressing image ${error.message}`);
        }
    }

    /**
     * Setup image directory
     *
     * @returns Multer instance
     */
    public static setupImageDirectory(): Multer
    {
        const storage: StorageEngine = multer.diskStorage({
            destination: ImageUtils.IMAGE_DIRECTORY,
            filename: (req: Request, file: Express.Multer.File, cb: (error: (Error | null), destination: string) => void): void =>
            {
                const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.originalname}`;
                req.body.image = `/images/${fileName}`;
                cb(null, fileName);
            }
        });

        return multer({
            storage,
            limits: { fileSize: 5 * 1024 * 1024 },
            fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void =>
            {
                if (!file.mimetype.startsWith("image/"))
                {
                    return cb(new ValidationError(ValidationError.INPUT, "Only image files are allowed"));
                }

                cb(null, true);
            } });
    }
}
