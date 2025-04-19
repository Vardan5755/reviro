import { PuppeteerError } from "@errors/PuppeteerError";
import { FileUtils } from "@utils/image/FileUtils";
import fsExtra from "fs-extra";
import path from "node:path";
import puppeteer, { Browser, LaunchOptions, Page } from "puppeteer";
import { IDirectoryTypes } from "@utils/image/io/IFileUtils";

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
     */
    public static async generatePdf(html: string, outputPath: string): Promise<void>
    {
        try
        {
            const options: LaunchOptions = {
                headless: true,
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

            await page.pdf({
                path: outputPath,
                printBackground: true
            });

            await browser.close();
        }
        catch (error)
        {
            throw new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, `Error generating PDF: ${error.message}`);
        }
    }

    /**
     * Saves the PDF to the given path.
     *
     * @param filename - The name of the file to save.
     * @param html - The HTML to generate the PDF from.
     * @param outputDir - The directory to save the PDF to.
     * @returns The path to the saved PDF.
     */
    public static async savePdf(html: string, filename: string = `${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`, outputDir: string = PdfUtils.CERTIFICATES_DIRECTORY): Promise<{
        outputPath: string;
        staticPath: string;
    }>
    {
        try
        {
            await fsExtra.ensureDir(outputDir);
            const outputPath: string = path.join(outputDir, filename);
            await PdfUtils.generatePdf(html, outputPath);

            return { outputPath, staticPath: `/certificates/${filename}` };
        }
        catch (error)
        {
            throw new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, `Error generating PDF: ${error.message}`);
        }
    };
}
