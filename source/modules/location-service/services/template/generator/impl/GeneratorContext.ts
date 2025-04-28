import { InstantiationError } from "@errors/InstantiationError";
import { TemplateError } from "@errors/TemplateError";
import { PDFGeneratorImpl } from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import { TemplateGenerator } from "@modules/location-service/services/template/generator/TemplateGenerator";
import { ITemplate } from "@modules/location-service/services/io/ITemplate";
import { TemplateExtension } from "@modules/location-service/services/template/generator/io/IGenerator";
import { Browser } from "puppeteer";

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
    public setStrategy(format: TemplateExtension): void
    {
        this.strategy = PDFGeneratorImpl.getInstance(format);
    }

    /**
     * Generates a template with a QR code.
     *
     * @param template The template to be generated.
     * @param outputPath Path to save the generated template.
     * @param qrCodeContent Path to save the generated template.
     * @param qrFileName The name of the QR code file.
     * @param browser The browser instance to use (optional).
     */
    public async generateTemplate(
        template: ITemplate,
        outputPath: string,
        qrCodeContent: string,
        qrFileName: string,
        browser?: Browser
    ): Promise<void>
    {
        try
        {
            this.setStrategy(template.export_format);
            await this.strategy.generate(template, outputPath, qrCodeContent, qrFileName, browser);
        }
        catch (error)
        {
            throw new TemplateError(TemplateError.TEMPLATE_GENERATION_FAILED, `GeneratorContext: Error generating template: ${error.message}`);
        }
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}
