import { InstantiationError } from "@errors/InstantiationError";
import { TemplateError } from "@errors/TemplateError";
import {
    TemplateFormats
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {
    TemplateGenerator
} from "@modules/location-service/services/template/generator/TemplateGenerator";
import { createLogger } from "@utils/logger/Log";
import fsExtra from "fs-extra";
import path from "node:path";
import pino from "pino";
import sharp, { AvailableFormatInfo, FormatEnum, Sharp } from "sharp";

const logger: pino.Logger = createLogger(module);

export class ImageGeneratorImpl implements TemplateGenerator
{
    /**
     * Directory to get predefined templates.
     * @private
     */
    private static readonly TEMPLATES_DIRECTORY: string = path.resolve(__dirname, "../../../../../../configs/");

    /**
     * Singleton instance of PDFGenerator.
     * @private
     */
    private static instances: { [format: string]: ImageGeneratorImpl } = {};

    /**
     * The format of the image.
     * @private
     */
    private format: keyof FormatEnum | AvailableFormatInfo;

    /**
     * Creates an instance of ImageGenerator.
     * @param enforce - Enforces the singleton pattern.
     * @param format - The format of the image.
     */
    constructor(enforce: () => void, format: keyof FormatEnum | AvailableFormatInfo)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ImageGeneratorImpl.getInstance() instead of new.");
        }

        this.format = format;
    }

    /**
     * Returns the singleton instance of `ImageGeneratorImpl`.
     *
     * @param format
     */
    public static getInstance(format: TemplateFormats): ImageGeneratorImpl
    {
        if (!this.instances[format])
        {
            this.instances[format] = new ImageGeneratorImpl(Enforce, format);
        }

        return this.instances[format];
    }

    /**
     * Generates an image template with a QR code.
     *
     * @param outputPath Path to save the generated template.
     * @param qrCodeBuffer Buffer containing the QR code.
     * @param x X-coordinate to place the QR code.
     * @param y Y-coordinate to place the QR code.
     * @param width Width of the QR code.
     * @param height Height of the QR code.
     * @param templatePath Path to the predefined template.
     */
    public async generate(
        outputPath: string,
        qrCodeBuffer: Buffer,
        x: number,
        y: number,
        width: number,
        height: number,
        templatePath: string
    ): Promise<void>
    {
        try
        {
            const qrImage: Sharp = sharp(qrCodeBuffer).resize(width, height);
            const qrComposite: Buffer = await qrImage.toBuffer();

            await fsExtra.ensureFile(outputPath);

            await sharp(`${ImageGeneratorImpl.TEMPLATES_DIRECTORY}/${templatePath}`)
                .composite([
                    {
                        input: qrComposite,
                        top: Math.round(y),
                        left: Math.round(x)
                    }
                ])
                .toFormat(this.format)
                .toFile(outputPath);
        }
        catch (error)
        {
            const errMessage: string = `Error generating image template: ${error.message}`;
            logger.error(errMessage);
            throw new TemplateError(TemplateError.IMAGE_GENERATION_FAILED, errMessage);
        }
    }

    // TODO: use this code to handle templates of varying sizes dynamically
    // async generate(
    //     templatePath: string, // Path to the predefined template
    //     outputPath: string,   // Path to save the generated image
    //     qrCodeBuffer: Buffer, // QR code buffer
    //     x: number,
    //     y: number,
    //     width: number,
    //     height: number
    //   ): Promise<void> {
    //     // Get the dimensions of the template
    //     const metadata = await sharp(templatePath).metadata();
    //     const { width: imageWidth, height: imageHeight } = metadata;
    //
    //     if (!imageWidth || !imageHeight) {
    //       throw new Error("Unable to retrieve template dimensions");
    //     }
    //
    //     // Scale QR code coordinates relative to the image size
    //     const scaledX = (x / 595) * imageWidth; // Assuming 595 is A4 width
    //     const scaledY = (y / 842) * imageHeight; // Assuming 842 is A4 height
    //     const scaledWidth = (width / 595) * imageWidth;
    //     const scaledHeight = (height / 842) * imageHeight;
    //
    //     const qrImage = sharp(qrCodeBuffer).resize(scaledWidth, scaledHeight);
    //     const qrComposite = await qrImage.toBuffer();
    //
    //     await sharp(templatePath)
    //       .composite([{ input: qrComposite, top: Math.round(scaledY), left: Math.round(scaledX) }])
    //       .toFile(outputPath);
    //   }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}
