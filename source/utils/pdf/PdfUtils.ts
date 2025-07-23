import { FileUtils } from "@utils/image/FileUtils";
import fsExtra from "fs-extra";
import path from "node:path";
import { IDirectoryTypes } from "@utils/image/io/IFileUtils";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import { TemplateFormat } from "@common/io/enum/Templates";
import {
    ImageTemplateType,
    TemplateExtension
} from "@modules/location-service/services/template/generator/io/IGenerator";
import puppeteer, { Browser, Page, PaperFormat } from "puppeteer";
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
     * @param browser - The browser instance to use (optional).
     */
    public static async generatePdf(
        html: string,
        outputPath: string,
        export_format: string,
        format: string,
        dimensions: IDimensions,
        browser?: Browser
    ): Promise<void>
    {
        let localBrowser: Browser | undefined;

        try
        {
            const usedBrowser: Browser = browser ?? await PdfUtils.launchBrowser();

            if (!browser)
            {
                localBrowser = usedBrowser;
            }

            const page: Page = await usedBrowser.newPage();
            await page.setContent(html, { waitUntil: "networkidle0" });

            switch (export_format)
            {
                case TemplateExtension.PDF:
                    await page.pdf({ path: outputPath, preferCSSPageSize: true, format: format as PaperFormat });
                    break;
                case TemplateExtension.PNG:
                case TemplateExtension.JPEG:
                    const defaultSize = { width: 1280, height: 720 };
                    const { width, height } = dimensions ?? defaultSize;
                    await page.setViewport({ width, height });
                    await page.screenshot({
                        path: outputPath,
                        type: export_format as ImageTemplateType
                    });
                    break;
                default:
                    logger.warn(`Unsupported template format: ${export_format}`);
            }

            await page.close();
        }
        catch (error)
        {
            throw new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, `Error generating PDF: ${error.message}`);
        }
        finally
        {
            if (localBrowser)
            {
                await localBrowser.close();
            }
        }
    }

    /**
     * Launches a new browser instance.
     *
     * @returns The launched browser instance.
     */
    public static launchBrowser(): Promise<Browser> {
        return puppeteer.launch({
            headless: true,
            timeout: 0,
            ignoreDefaultArgs: ["--disable-extensions", "--allow-pre-commit-input"],
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--single-process',
                '--no-zygote',
            ],
            ...(process.env.NODE_ENV === "staging" ? { executablePath: "/usr/bin/chromium-browser" } : {})
        });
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
     * @param browser - The browser instance to use (optional).
     * @returns The path to the saved PDF.
     */
    public static async savePdf(
        html: string,
        outputDir: string = PdfUtils.CERTIFICATES_DIRECTORY,
        filename: string = `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
        export_format: string = TemplateExtension.PDF,
        print_format: string = TemplateFormat.A4,
        dimensions: IDimensions = null,
        browser?: Browser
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
            await PdfUtils.generatePdf(html, outputPath, export_format, print_format, dimensions, browser);

            return { outputPath, staticPath: `/certificates/${fileNameWithExtension}` };
        }
        catch (error)
        {
            throw error;
        }
    };
}
