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
     */
    public async generate(template: ITemplate, outputPath: string, qrCodeContent: string, qrFileName: string): Promise<void>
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
                template.material_type
            );
        }
        catch (error)
        {
            throw error;
        }
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}

