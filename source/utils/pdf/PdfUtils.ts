import { FileUtils } from "@utils/image/FileUtils";
import fsExtra from "fs-extra";
import path from "node:path";
import { IDirectoryTypes } from "@utils/image/io/IFileUtils";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import { TemplateFormat } from "@common/io/enum/Templates";
import wkhtmltopdf from "wkhtmltopdf";
import {
    ImageTemplateType,
    PdfFormatType,
    TemplateExtension
} from "@modules/location-service/services/template/generator/io/IGenerator";
import { FileError } from "@errors/FileError";
import fs from "fs";
import nodeHtmlToImage from "node-html-to-image";
import sharp from "sharp";
import puppeteer, { Browser, LaunchOptions, Page, PaperFormat } from "puppeteer";
import { PuppeteerError } from "@errors/PuppeteerError";
import { IDimensions } from "@utils/pdf/io/IPdf";

const logger: pino.Logger = createLogger(module);

/**
 * Utility class for PDF generation.
 */
export class PdfUtils
{
    /**
     * The directory to save the certificates to.
     * @private
     */
    private static readonly CERTIFICATES_DIRECTORY: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public/certificates");

    /**
     * Generates a PDF from the given HTML.
     *
     * @param html - The HTML to generate the PDF from.
     * @param outputPath - The path to save the PDF to.
     * @param export_format - The format to export the PDF in.
     * @param format - The format of the PDF.
     * @param dimensions - The dimensions of the PDF.
     */
    public static async generatePdf(
        html: string,
        outputPath: string,
        export_format: string,
        format: string,
        dimensions: IDimensions
    ): Promise<void>
    {
        try
        {
            const options: LaunchOptions = {
                headless: true,
                timeout: 0,
                ignoreDefaultArgs: ["--disable-extensions"],
                args: [
                    "--no-sandbox",
                    "--disabled-setupid-sandbox"
                ]
            };

            if (process.env.NODE_ENV === "staging")
            {
                options.executablePath = "/usr/bin/chromium-browser";
            }

            const browser: Browser = await puppeteer.launch(options);
            const page: Page = await browser.newPage();

            await page.setContent(html, { waitUntil: "networkidle0" });

            switch (export_format)
            {
                case TemplateExtension.PDF:
                {
                    await page.pdf({ path: outputPath, preferCSSPageSize: true, format: format as PaperFormat });
                    break;
                }
                case TemplateExtension.PNG:
                case TemplateExtension.JPEG:
                {
                    const defaultSize = { width: 1280, height: 720 };
                    const { width, height } = dimensions ?? defaultSize;
                    await page.setViewport({ width, height });
                    await page.screenshot({
                        path: outputPath, type: export_format as ImageTemplateType
                    });
                    break;
                }
                default:
                    logger.warn(`Unsupported template format: ${export_format}`);
            }

            await browser.close();
        }
        catch (error)
        {
            throw new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, `Error generating PDF: ${error.message}`);
        }
    }

    public static async generate(
        html: string,
        outputPath: string,
        export_format: string,
        format: string,
        dimensions: IDimensions
    ): Promise<void>
    {
        try
        {
            switch (export_format)
            {
                case TemplateExtension.PDF: {
                    await new Promise<void>((resolve, reject) =>
                    {
                        const stream = wkhtmltopdf(html, {
                            pageSize: format as PdfFormatType || "A4",
                            output: outputPath,
                            disableSmartShrinking: true,
                            marginTop: "0",
                            marginBottom: "0",
                            marginLeft: "0",
                            marginRight: "0"
                        });

                        stream.on("error", (err) =>
                        {
                            reject(new FileError(FileError.PDF_GENERATION_FAILED, `wkhtmltopdf error: ${err.message}`));
                        });

                        stream.on("finish", () => resolve());
                    });

                    break;
                }

                case TemplateExtension.PNG:
                case TemplateExtension.JPEG: {
                    const imageBuffer = await nodeHtmlToImage({
                        html,
                        type: "png",
                        quality: 100,
                        encoding: "binary"
                    }) as Buffer;

                    const defaultSize = { width: 1280, height: 720 };
                    const { width, height } = dimensions ?? defaultSize;

                    if (export_format === TemplateExtension.JPEG)
                    {
                        const jpegBuffer = await sharp(imageBuffer)
                            .jpeg({ quality: 90 })
                            .resize(width, height)
                            .toBuffer();

                        fs.writeFileSync(outputPath, jpegBuffer);
                    }
                    else
                    {
                        fs.writeFileSync(outputPath, imageBuffer);
                    }

                    break;
                }

                default:
                    logger.warn(`Unsupported template format: ${export_format}`);
            }
        }
        catch (error: any)
        {
            throw new FileError(FileError.PDF_GENERATION_FAILED, `Error generating ${export_format}: ${error.message}`);
        }
    }

    /**
     * Saves the PDF to the given path.
     *
     * @param filename - The name of the file to save.
     * @param html - The HTML to generate the PDF from.
     * @param outputDir - The directory to save the PDF to.
     * @param export_format - The format to export the PDF in.
     * @param print_format - The print_format of the PDF.
     * @param dimensions - The dimensions of the Image
     * @returns The path to the saved PDF.
     */
    public static async savePdf(
        html: string,
        outputDir: string = PdfUtils.CERTIFICATES_DIRECTORY,
        filename: string = `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
        export_format: string = TemplateExtension.PDF,
        print_format: string = TemplateFormat.A4,
        dimensions: IDimensions = null
    ): Promise<{
            outputPath: string;
            staticPath: string;
        }>
    {
        try
        {
            await fsExtra.ensureDir(outputDir);
            const fileNameWithExtension = `${filename}.${export_format}`;
            const outputPath: string = path.join(outputDir, fileNameWithExtension);
            await PdfUtils.generatePdf(html, outputPath, export_format, print_format, dimensions);

            return { outputPath, staticPath: `/certificates/${fileNameWithExtension}` };
        }
        catch (error)
        {
            throw error;
        }
    };
}
