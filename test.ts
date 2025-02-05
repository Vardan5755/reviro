import { InstantiationError } from "@errors/InstantiationError";
import {
    RenderCase
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {
    TemplateGenerator
} from "@modules/location-service/services/template/generator/TemplateGenerator";
import { createLogger } from "@utils/logger/Log";
import fsExtra from "fs-extra";
import path from "node:path";
import { PDFDocument, PDFImage, PDFPage, rgb } from "pdf-lib";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * PDF template generator.
 */
export class PDFGeneratorImpl implements TemplateGenerator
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
     * @param qrCodeContent Content of the QR code.
     * @param renderCase Render case of the template.
     * @param x X-coordinate to place the QR code.
     * @param y Y-coordinate to place the QR code.
     * @param text_x X-coordinate to place the text.
     * @param text_y Y-coordinate to place the text.
     * @param width Width of the QR code.
     * @param height Height of the QR code.
     * @param text_input_width Width of the text input.
     * @param templatePath Path to the template file.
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
            const pdfDoc: PDFDocument = await PDFDocument.load(fsExtra.readFileSync(`${PDFGeneratorImpl.TEMPLATES_DIRECTORY}/${templatePath}`));
            const firstPage: PDFPage = pdfDoc.getPages()[0];

            switch (renderCase)
            {
                case RenderCase.URL_ONLY:
                    this.addUrlToPdf(firstPage, qrCodeContent, text_x, text_y, text_input_width);
                    break;
                case RenderCase.QR_AND_URL:
                    await this.addQrToPdf(pdfDoc, firstPage, qrCodeBuffer, x, y, width, height);
                    this.addUrlToPdf(firstPage, qrCodeContent, text_x, text_y, text_input_width);
                    break;
                case RenderCase.QR_ONLY:
                    await this.addQrToPdf(pdfDoc, firstPage, qrCodeBuffer, x, y, width, height);
                    break;
                default:
                    logger.warn(`PdfGenerator:Unhandled render case: ${renderCase}`);
                    break;
            }

            await fsExtra.ensureFile(outputPath);
            const pdfBytes: Uint8Array = await pdfDoc.save();
            fsExtra.writeFileSync(outputPath, pdfBytes);
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Adds a URL to a PDF.
     *
     * @param page - The PDF page to add the URL to.
     * @param url - The URL to add.
     * @param x - The X-coordinate to place the URL.
     * @param y - The Y-coordinate to place the URL.
     * @param text_input_width - The width of the green sidebar.
     * @private
     */
    private addUrlToPdf(
        page: any,
        url: string,
        x: number,
        y: number,
        text_input_width: number
    ): void
    {
        try
        {
            let fontSize: number = this.calculateFontSizeForPdf(url, 270);

            let estimatedCharWidth: number = fontSize * 0.54;
            let estimatedTextWidth: number = url.length * estimatedCharWidth;

            while (estimatedTextWidth > 270 && fontSize > 8)
            {
                fontSize -= 0.5;
                estimatedCharWidth = fontSize * 0.54;
                estimatedTextWidth = url.length * estimatedCharWidth;
            }

            const centeredTextX = x + (270 / 2) - (estimatedTextWidth / 2);

            page.drawText(url, {
                x: centeredTextX,
                y,
                size: fontSize,
                color: rgb(1, 1, 1)
            });
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Adds a QR code to a PDF.
     *
     * @param pdfDoc - The PDF document to add the QR code to.
     * @param page - The PDF page to add the QR code to.
     * @param qrCodeBuffer - The buffer containing the QR code.
     * @param x - The X-coordinate to place the QR code.
     * @param y - The Y-coordinate to place the QR code.
     * @param width - The width of the QR code.
     * @param height - The height of the QR code.
     * @private
     */
    private async addQrToPdf(
        pdfDoc: PDFDocument,
        page: PDFPage,
        qrCodeBuffer: Buffer,
        x: number,
        y: number,
        width: number,
        height: number
    ): Promise<void>
    {
        try
        {
            const qrImage: PDFImage = await pdfDoc.embedPng(qrCodeBuffer);

            page.drawImage(qrImage, {
                x,
                y,
                width,
                height
            });
        }
        catch (error)
        {
            throw error;
        }
    }

    /**
     * Dynamically calculates font size based on URL length and sidebar width.
     *
     * @param url The URL to calculate font size for.
     * @param text_input_width The width of the green sidebar.
     * @returns The calculated font size.
     */
    private calculateFontSizeForPdf(url: string, text_input_width: number): number
    {
        const minFontSize = 16; // 🔹 Matches Image Generator
        const maxFontSize = 50; // 🔹 Matches Image Generator
        const baseFontSize = 40; // 🔹 Matches Image Generator

        // ✅ **Matches Image Generator Text Width Estimation**
        const estimatedCharWidth = 0.55 * baseFontSize;
        const estimatedTextWidth = url.length * estimatedCharWidth;

        // ✅ **Better Scaling Factor (Same as Image Generator)**
        const scaledFontSize = (text_input_width / estimatedTextWidth) * baseFontSize;

        // ✅ Strictly enforce limits
        return Math.max(minFontSize, Math.min(maxFontSize, scaledFontSize));
    }
}

/**
 * Enforces the singleton pattern.
 */
function Enforce(): void
{
}

