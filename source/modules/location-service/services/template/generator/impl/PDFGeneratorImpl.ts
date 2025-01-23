import { InstantiationError } from "@errors/InstantiationError";
import {
    TemplateGenerator
} from "@modules/location-service/services/template/generator/TemplateGenerator";
import fsExtra from "fs-extra";
import path from "node:path";
import { PDFDocument, PDFImage, PDFPage } from "pdf-lib";

/**
 * PDF template generator.
 */
export class PDFGeneratorImpl implements TemplateGenerator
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
    private static instance: PDFGeneratorImpl;

    /**
     * Creates an instance of PDFGenerator.
     * @param enforce - Enforces the singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PDFGenerator.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of `PDFGeneratorImpl`.
     * If the instance does not exist, it creates one.
     */
    public static getInstance(): PDFGeneratorImpl
    {
        if (!PDFGeneratorImpl.instance)
        {
            PDFGeneratorImpl.instance = new PDFGeneratorImpl(Enforce);
        }

        return PDFGeneratorImpl.instance;
    }

    /**
     * Generates a PDF template with a QR code.
     *
     * @param outputPath Path to save the generated template.
     * @param qrCodeBuffer Buffer containing the QR code.
     * @param x X-coordinate to place the QR code.
     * @param y Y-coordinate to place the QR code.
     * @param width Width of the QR code.
     * @param height Height of the QR code.
     * @param templatePath Path to the template file.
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
            const pdfDoc: PDFDocument = await PDFDocument.load(fsExtra.readFileSync(`${PDFGeneratorImpl.TEMPLATES_DIRECTORY}/${templatePath}`));
            const firstPage: PDFPage = pdfDoc.getPages()[0];
            const qrImage: PDFImage = await pdfDoc.embedPng(qrCodeBuffer);

            firstPage.drawImage(qrImage, {
                x,
                y,
                width,
                height
            });

            await fsExtra.ensureFile(outputPath);
            const pdfBytes: Uint8Array = await pdfDoc.save();
            fsExtra.writeFileSync(outputPath, pdfBytes);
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

