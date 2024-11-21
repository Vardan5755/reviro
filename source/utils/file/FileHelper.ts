import { ServerError } from "@errors/ServerError";
import sharp from "sharp";

/**
 * File helper class
 */
export class FileHelper
{
    /**
     * Compress image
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
}
