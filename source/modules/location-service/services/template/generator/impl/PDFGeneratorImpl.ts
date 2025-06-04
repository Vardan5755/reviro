import { InstantiationError } from "@errors/InstantiationError";
import { TemplateGenerator } from "@modules/location-service/services/template/generator/TemplateGenerator";
import { PdfUtils } from "@utils/pdf/PdfUtils";
import { HandlebarsUtils } from "@utils/rendering/HandlebarsUtils";
import { FileUtils } from "@utils/image/FileUtils";
import { IDirectoryTypes } from "@utils/image/io/IFileUtils";
import { ITemplate } from "@modules/location-service/services/io/ITemplate";
import {
    RenderCase,
    TemplateContentMappings,
    TemplateExtension,
    TemplateType
} from "@modules/location-service/services/template/generator/io/IGenerator";
import { SupportedLocale } from "@common/io/enum/Language";
import { IDimensions } from "@utils/pdf/io/IPdf";
import { Browser } from "puppeteer";

/**
 * PDF template generator.
 */
export class PDFGeneratorImpl implements TemplateGenerator
{
    /**
     * Directory to get predefined templates.
     * @private
     */
    private static readonly TEMPLATES_DIRECTORY: string = FileUtils.resolvePathFromProjectRoot("assets");

    /**
     * Mounted storage path.
     * @private
     */
    private static readonly MOUNTED_STORAGE_PATH: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public");

    /**
     * Singleton instance of PDFGenerator.
     * @private
     */
    private static instances: { [format: string]: PDFGeneratorImpl } = {};

    /**
     * The format of the image.
     * @private
     */
    private readonly format: string;

    /**
     * Creates an instance of PDFGenerator.
     * @param enforce - Enforces the singleton pattern.
     * @param format - The format of the image.
     */
    constructor(enforce: () => void, format: string)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PDFGenerator.getInstance() instead of new.");
        }

        this.format = format;
    }

    /**
     * Returns the singleton instance of `PDFGeneratorImpl`.
     * If the instance does not exist, it creates one.
     */
    public static getInstance(format: TemplateExtension): PDFGeneratorImpl
    {
        if (!this.instances[format])
        {
            this.instances[format] = new PDFGeneratorImpl(Enforce, format);
        }

        return this.instances[format];
    }

    /**
     * Generates a PDF template with a QR code.
     *
     * @param template The template to be generated.
     * @param outputPath Path to save the generated template.
     * @param qrCodeContent Path to save the generated template.
     * @param qrFileName Name of the QR code file.
     * @param browser The browser instance to use (optional).
     */
    public async generate(template: ITemplate, outputPath: string, qrCodeContent: string, qrFileName: string, browser?: Browser): Promise<void>
    {
        try
        {
            const { render_case, name } = template;

            const templateContentDestination = `template_${name.split("_").at(-1)}`;
            const data: Record<string, any> = TemplateContentMappings[template.locale || SupportedLocale.EN][template.template_type || TemplateType.DEFAULT][templateContentDestination];

            const isQrNeeded: boolean = [
                RenderCase.QR_ONLY,
                RenderCase.QR_AND_URL
            ].some((renderCase: RenderCase): boolean => render_case === renderCase);

            if (isQrNeeded)
            {
                await FileUtils.waitForFile(`${PDFGeneratorImpl.MOUNTED_STORAGE_PATH}/template-qrs/${qrFileName}`, 5000, 500);
                data.qr_src = `${process.env.APP_HOST}/template-qrs/${qrFileName}`;
            }

            const isUrlNeeded: boolean = [
                RenderCase.URL_ONLY,
                RenderCase.QR_AND_URL
            ].some((renderCase: RenderCase): boolean => render_case === renderCase);

            if (isUrlNeeded)
            {
                data.heroboard_url = qrCodeContent;
            }

            const templateFullPath: string = `${PDFGeneratorImpl.TEMPLATES_DIRECTORY}/${template.file_path}/template.html`;

            const html: string = await HandlebarsUtils.renderHtml(data, templateFullPath);

            await PdfUtils.savePdf(
                html,
                FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public/templates"),
                outputPath,
                this.format,
                this.getEffectivePrintFormat(template.material_type),
                this.getEffectiveDimensions(template.material_type),
                browser
            );
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Returns the effective print format based on the material type.
     *
     * @param material_type The material type.
     * @returns The effective print format.
     */
    private getEffectivePrintFormat(material_type: string): string
    {
        // TODO: convert to enum
        switch (material_type)
        {
            case "a_3":
                return "A3";
            case "a_4":
            case "letterhead":
            case "business_card":
                return "A4";
            case "a_6":
                return "A6";
            default:
                return undefined;
        }
    }

    /**
     * Returns the effective dimensions based on the material type.
     *
     * @param material_type The material type.
     * @returns The effective dimensions.
     */
    private getEffectiveDimensions(material_type: string): IDimensions
    {
        // TODO: convert to enum
        switch (material_type)
        {
            case "presentation_slide_9_16":
            case "social_media_story":
                return { width: 1080, height: 1920 };
            case "presentation_slide_16_9":
                return { width: 1920, height: 1080 };
            case "social_media_post":
                return { width: 1080, height: 1350 };
            case "website_graphics":
                return { width: 1440, height: 450 };
            default:
                return undefined;
        }
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}

