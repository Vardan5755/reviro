import {PuppeteerError} from "@errors/PuppeteerError";
import {PdfUtils} from "@utils/pdf/PdfUtils";
import fsExtra from "fs-extra";
import path from "node:path";
import puppeteer from "puppeteer";
import {IDimensions} from "@utils/pdf/io/IPdf";
import {TemplateExtension} from "@modules/location-service/services/template/generator/io/IGenerator";
import {TemplateFormat} from "@common/io/enum/Templates";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

const logger: pino.Logger = createLogger(module);

jest.mock("puppeteer");
jest.mock("fs-extra");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("PdfUtils", (): void => {
    describe("generatePdf", (): void => {
        const mockSetContent = jest.fn().mockResolvedValue(undefined);
        const mockPdf = jest.fn().mockResolvedValue(undefined);
        const mockClose = jest.fn().mockResolvedValue(undefined);
        const mockNewPage = jest.fn().mockResolvedValue({
            setContent: mockSetContent,
            pdf: mockPdf,
            close: mockClose
        });
        const html = "<html><body>QR code and template content here</body></html>";
        const outputPath = "output/path";
        const export_format = TemplateExtension.PDF;
        const format = "A4";
        const browser = undefined;
        const dimensions: IDimensions = {
            width: 200,
            height: 200
        };

        it("should generate PDF successfully", async (): Promise<void> => {
            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPage,
                close: mockClose
            });

            await PdfUtils.generatePdf(html, outputPath, export_format, format, dimensions, browser);

            expect(puppeteer.launch).toHaveBeenCalledWith(expect.objectContaining({
                headless: true,
                args: expect.arrayContaining([
                    "--no-sandbox",
                    "--disabled-setupid-sandbox"
                ]),
                ignoreDefaultArgs: expect.arrayContaining(["--disable-extensions"])
            }));
            expect(mockNewPage).toHaveBeenCalled();
            expect(mockSetContent).toHaveBeenCalledWith(html, {waitUntil: "networkidle0"});
            expect(mockPdf).toHaveBeenCalledWith(expect.objectContaining({
                format: "A4",
                path: "output/path",
                preferCSSPageSize: true
            }));
            expect(mockClose).toHaveBeenCalled();
        });

        it("should log a warning for unsupported template format", async (): Promise<void> => {

            const mockNewPageForDefault = jest.fn().mockResolvedValue({
                setContent: mockSetContent,
                close: mockClose
            });

            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPageForDefault,
                close: mockClose
            });

            const unsupportedFormat = "UNSUPPORTED_FORMAT";

            await PdfUtils.generatePdf(html, outputPath, unsupportedFormat, format, dimensions, browser);

            expect(logger.warn).toHaveBeenCalledWith(`Unsupported template format: ${unsupportedFormat}`);
        });

        it("should use default dimensions if none provided for JPEG", async (): Promise<void> => {
            const mockSetViewport = jest.fn().mockResolvedValue(undefined);
            const mockScreenshot = jest.fn().mockResolvedValue(undefined);

            const mockNewPageForImage = jest.fn().mockResolvedValue({
                setContent: mockSetContent,
                setViewport: mockSetViewport,
                screenshot: mockScreenshot,
                close: mockClose
            });

            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPageForImage,
                close: mockClose
            });

            const imageFormat = TemplateExtension.JPEG;

            await PdfUtils.generatePdf(html, outputPath, imageFormat, format, null, browser);

            expect(mockSetViewport).toHaveBeenCalledWith({width: 1280, height: 720});
            expect(mockScreenshot).toHaveBeenCalledWith(expect.objectContaining({
                path: outputPath,
                type: imageFormat
            }));
        });


        it("should generate PDF successfully and handle staging environment", async (): Promise<void> => {
            process.env.NODE_ENV = "staging";

            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPage,
                close: mockClose
            });

            await PdfUtils.generatePdf(html, outputPath, export_format, format, dimensions, browser);

            expect(puppeteer.launch).toHaveBeenCalledWith(expect.objectContaining({
                headless: true,
                args: expect.arrayContaining([
                    "--no-sandbox",
                    "--disabled-setupid-sandbox"
                ]),
                ignoreDefaultArgs: expect.arrayContaining(["--disable-extensions"]),
                executablePath: "/usr/bin/chromium-browser"
            }));
            expect(mockNewPage).toHaveBeenCalled();
            expect(mockSetContent).toHaveBeenCalledWith(html, {waitUntil: "networkidle0"});
            expect(mockPdf).toHaveBeenCalledWith(expect.objectContaining({
                format: "A4",
                path: "output/path",
                preferCSSPageSize: true
            }));
            expect(mockClose).toHaveBeenCalled();
        });

        it("should throw a PuppeteerError when PDF generation fails", async (): Promise<void> => {
            (puppeteer.launch as jest.Mock) = jest.fn().mockRejectedValue(new Error("Launch failed"));

            await expect(PdfUtils.generatePdf(html, outputPath, export_format, format, dimensions, browser)).rejects.toThrow(
                new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, "Error generating PDF: Launch failed")
            );
        });
    });

    describe("savePdf", (): void => {
        const html = "<html><body><h1>Test</h1></body></html>";
        const filename = "test.pdf";
        const outputDir: string = path.resolve(__dirname, "../../../public/certificates");

        it("should save PDF successfully", async (): Promise<void> => {
            const mockEnsureDir = jest.fn().mockResolvedValue(undefined);
            const mockGeneratePdf = jest.fn().mockResolvedValue(undefined);
            (fsExtra.ensureDir as jest.Mock) = mockEnsureDir;
            PdfUtils.generatePdf = mockGeneratePdf;

            const result = await PdfUtils.savePdf(html, outputDir, filename);

            expect(fsExtra.ensureDir).toHaveBeenCalledWith(outputDir);
            expect(mockGeneratePdf).toHaveBeenCalledWith(
                html,
                path.join(outputDir, `${filename}.pdf`),
                TemplateExtension.PDF,
                TemplateFormat.A4,
                null,
                undefined
            );

            expect(result).toEqual({
                outputPath: path.join(outputDir, `${filename}.pdf`),
                staticPath: `/certificates/${filename}.pdf`
            });
        });

        it("should throw a PuppeteerError when saving PDF fails", async (): Promise<void> => {
            (fsExtra.ensureDir as jest.Mock) = jest.fn().mockRejectedValue(new Error("Directory error"));

            await expect(PdfUtils.savePdf(html, filename, outputDir)).rejects.toThrow(
                new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, "Directory error")
            );
        });
    });
});
