import { InstantiationError } from "@errors/InstantiationError";
import { TemplateError } from "@errors/TemplateError";
import {
    ImageGeneratorImpl
} from "@modules/location-service/services/template/generator/impl/ImageGeneratorImpl";
import {
    PDFGeneratorImpl
} from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import {
    FontSizeMappings,
    IFontSizeMapping,
    TemplateFormats
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {
    TemplateGenerator
} from "@modules/location-service/services/template/generator/TemplateGenerator";
import { AvailableFormatInfo, FormatEnum } from "sharp";

/**
 * Context class for generating templates.
 */
export class GeneratorContext
{
    /**
     * Singleton instance of GeneratorContext.
     * @private
     */
    private static instance: GeneratorContext;

    /**
     * Strategy for generating templates.
     *
     * @private
     */
    private strategy: TemplateGenerator;

    /**
     * Constructs a new instance of the `GeneratorContext` class.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GeneratorContext.getInstance() instead of new.");
        }
    }

    public static getInstance(): GeneratorContext
    {
        if (!this.instance)
        {
            this.instance = new GeneratorContext(Enforce);
        }

        return this.instance;
    }

    /**
     * Sets the strategy for generating templates.
     *
     * @param format
     */
    public setStrategy(format: keyof FormatEnum | AvailableFormatInfo): void
    {
        switch (format)
        {
            case TemplateFormats.PDF:
                this.strategy = PDFGeneratorImpl.getInstance();
                break;
            case TemplateFormats.PNG:
                this.strategy = ImageGeneratorImpl.getInstance(TemplateFormats.PNG);
                break;
            case TemplateFormats.JPG:
                this.strategy = ImageGeneratorImpl.getInstance(TemplateFormats.JPG);
                break;
            default:
                throw new TemplateError(TemplateError.UNSUPPORTED_TEMPLATE_FORMAT, `Unsupported format: ${format}`);
        }
    }

    /**
     * Generates a template with a QR code.
     *
     * @param format The format of the template.
     * @param templatePath Path to the template file.
     * @param renderCase The render case of the template.
     * @param outputPath Path to save the generated template.
     * @param qrCodeBuffer Buffer containing the QR code.
     * @param qrCodeContent Content of the QR code.
     * @param x X-coordinate to place the QR code.
     * @param y Y-coordinate to place the QR code.
     * @param text_x X-coordinate to place the text.
     * @param text_y Y-coordinate to place the text.
     * @param width Width of the QR code.
     * @param height Height of the QR code.
     * @param text_input_width Width of the text input.
     */
    public async generateTemplate(
        format: TemplateFormats,
        templatePath: string,
        renderCase: string,
        outputPath: string,
        qrCodeBuffer: Buffer,
        qrCodeContent: string,
        x: number,
        y: number,
        text_x: number,
        text_y: number,
        width: number,
        height: number,
        text_input_width: number
    ): Promise<void>
    {
        try
        {
            this.setStrategy(format);
            await this.strategy.generate(outputPath, qrCodeBuffer, qrCodeContent, renderCase, x, y, text_x, text_y, width, height, text_input_width, templatePath);
        }
        catch (error)
        {
            throw new TemplateError(TemplateError.TEMPLATE_GENERATION_FAILED, `GeneratorContext: Error generating template: ${error.message}`);
        }
    }

    /**
     * Gets the font size based on the slug length.
     *
     * @param slug The slug to get the font size for.
     * @param isImage Whether the font size is for an image.
     * @param scalingFactor The scaling factor for the font size if it is for an image.
     * @returns The font size based on the slug length.
     */
    public static getFontSizeBasedOnSlug(slug: string, isImage: boolean = true, scalingFactor: number = 5): number
    {
        const length: number = slug.length;

        const { fontSize } = FontSizeMappings.find(({ maxLength }: IFontSizeMapping): boolean => length <= maxLength) || { fontSize: 9 };

        return isImage ? fontSize * scalingFactor : fontSize;
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}
