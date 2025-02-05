import { InstantiationError } from "@errors/InstantiationError";
import { TemplateError } from "@errors/TemplateError";
import {
    RenderCase,
    TemplateFormats
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {
    TemplateGenerator
} from "@modules/location-service/services/template/generator/TemplateGenerator";
import { createLogger } from "@utils/logger/Log";
import fsExtra from "fs-extra";
import path from "node:path";
import pino from "pino";
import sharp, {
    AvailableFormatInfo,
    FormatEnum,
    Metadata,
    OverlayOptions,
    Sharp
} from "sharp";

const logger: pino.Logger = createLogger(module);

export class ImageGeneratorImpl implements TemplateGenerator
{
    /**
     * Directory to get predefined templates.
     * @private
     */
    private static readonly TEMPLATES_DIRECTORY: string = path.resolve(__dirname, "../../../../../../../assets/");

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
     * @param qrCodeContent Content of the QR code.
     * @param renderCase Render case of the template.
     * @param x X-coordinate to place the QR code.
     * @param y Y-coordinate to place the QR code.
     * @param text_x X-coordinate to place the text.
     * @param text_y Y-coordinate to place the text.
     * @param width Width of the QR code.
     * @param height Height of the QR code.
     * @param text_input_width Width of the text input.
     * @param templatePath Path to the predefined template.
     */
    public async generate(
        outputPath: string,
        qrCodeBuffer: Buffer,
        qrCodeContent: string,
        renderCase: string,
        x: number,
        y: number,
        text_x: number,
        text_y: number,
        width: number,
        height: number,
        text_input_width: number,
        templatePath: string
    ): Promise<void>
    {
        try
        {
            await fsExtra.ensureFile(outputPath);

            const image: Sharp = sharp(`${ImageGeneratorImpl.TEMPLATES_DIRECTORY}/${templatePath}`);

            const composites: Array<OverlayOptions> = [];

            if (renderCase === RenderCase.QR_ONLY || renderCase === RenderCase.QR_AND_URL)
            {
                const qrComposite: OverlayOptions = await this.prepareQrComposite(qrCodeBuffer, x, y, width, height);
                composites.push(qrComposite);
            }

            if (renderCase === RenderCase.URL_ONLY || renderCase === RenderCase.QR_AND_URL)
            {
                const urlComposite: OverlayOptions = await this.prepareUrlComposite(image, qrCodeContent, text_x, text_y, text_input_width);
                composites.push(urlComposite);
            }

            await image
                .composite(composites)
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

    /**
     * Prepares the QR composite for the image.
     *
     * @param qrCodeBuffer The buffer containing the QR code.
     * @param x The x-coordinate to place the QR code.
     * @param y The y-coordinate to place the QR code.
     * @param width The width of the QR code.
     * @param height The height of the QR code.
     * @private
     */
    private async prepareQrComposite(
        qrCodeBuffer: Buffer,
        x: number,
        y: number,
        width: number,
        height: number
    ): Promise<OverlayOptions>
    {
        try
        {
            const qrImage: Sharp = sharp(qrCodeBuffer).resize(width, height);
            const qrComposite: Buffer = await qrImage.toBuffer();

            return {
                input: qrComposite,
                top: Math.round(y),
                left: Math.round(x)
            };
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Prepares the URL composite for the image.
     * @param image The image to composite.
     * @param url The URL to composite.
     * @param text_x The x-coordinate to place the text.
     * @param text_y The y-coordinate to place the text.
     * @param text_input_width The width of the green sidebar (text space).
     * @private
     */
    private async prepareUrlComposite(
        image: Sharp,
        url: string,
        text_x: number,
        text_y: number,
        text_input_width: number
    ): Promise<OverlayOptions>
    {
        try
        {
            const metadata: Metadata = await image.metadata();
            const { width: imageWidth, height: imageHeight } = metadata;

            const fontSize: number = this.calculateFontSizeForImage(url, text_input_width);

            const fontPath: string = path.resolve(__dirname, `${ImageGeneratorImpl.TEMPLATES_DIRECTORY}/fonts/template_url_font.ttf`);
            const fontBase64: string = fsExtra.readFileSync(fontPath).toString("base64");

            const estimatedCharWidth: number = fontSize * 0.54;
            const estimatedTextWidth: number = url.length * estimatedCharWidth;

            const centeredTextX: number = text_x + (text_input_width / 2) - (estimatedTextWidth / 2);
            const svgText: string =
                `
                <svg
                    xmlns="http://www.w3.org/2000/svg" width="${imageWidth}" height="${imageHeight}">
                    <defs>
                        <style>
                                @font-face {
                                  font-family: 'CustomFont';
                                  src: url(data:font/ttf;base64,${fontBase64}) format('truetype');
                                }
                                text {
                                  font-family: 'CustomFont', Arial, sans-serif;
                                  fill: white;
                                  font-size: ${fontSize}px;
                                }
                              </style>
                    </defs>
                    <text x="${centeredTextX}" y="${text_y}" text-anchor="start" dominant-baseline="middle">${url}</text>
                </svg>
                        `;

            return {
                input: Buffer.from(svgText),
                top: 0,
                left: 0
            };
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Calculates the dynamic font size for the image.
     *
     * @param url The URL to calculate the font size for.
     * @param greenBarWidth The width of the green sidebar where the text is placed.
     * @private
     */
    private calculateFontSizeForImage(url: string, greenBarWidth: number): number
    {
        const minFontSize = 16;
        const maxFontSize = 50;
        const baseFontSize = 40;

        const estimatedCharWidth: number = 0.55 * baseFontSize;
        const estimatedTextWidth: number = url.length * estimatedCharWidth;
        const scaledFontSize: number = (greenBarWidth / estimatedTextWidth) * baseFontSize;

        return Math.max(minFontSize, Math.min(maxFontSize, scaledFontSize));
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}
