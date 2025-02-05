import {PdfUtils} from "@utils/pdf/PdfUtils";
import puppeteer from "puppeteer";
import fsExtra from "fs-extra";
import path from "node:path";
import {PuppeteerError} from "@errors/PuppeteerError";

jest.mock("puppeteer");
jest.mock("fs-extra");

describe("PdfUtils", ():void => {
    describe("generatePdf", ():void => {
        it("should generate PDF successfully", async ():Promise<void> => {
            const mockSetContent = jest.fn().mockResolvedValue(undefined);
            const mockPdf = jest.fn().mockResolvedValue(undefined);
            const mockClose = jest.fn().mockResolvedValue(undefined);

            const mockNewPage = jest.fn().mockResolvedValue({
                setContent: mockSetContent,
                pdf: mockPdf,
            });

            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPage,
                close: mockClose,
            });

            const html = "<html><body><h1>Test</h1></body></html>";
            const outputPath = "output/test.pdf";

            await PdfUtils.generatePdf(html, outputPath);

            expect(puppeteer.launch).toHaveBeenCalledWith(expect.objectContaining({
                headless: true,
                args: expect.arrayContaining(["--no-sandbox", "--disabled-setupid-sandbox"]),
                ignoreDefaultArgs: expect.arrayContaining(["--disable-extensions"]),
            }));
            expect(mockNewPage).toHaveBeenCalled();
            expect(mockSetContent).toHaveBeenCalledWith(html, { waitUntil: "networkidle0" });
            expect(mockPdf).toHaveBeenCalledWith(expect.objectContaining({
                path: "output/test.pdf",
                printBackground: true,
            }));
            expect(mockClose).toHaveBeenCalled();
        });

        it("should generate PDF successfully and handle staging environment", async ():Promise<void> => {
            process.env.NODE_ENV = "staging";

            const mockSetContent = jest.fn().mockResolvedValue(undefined);
            const mockPdf = jest.fn().mockResolvedValue(undefined);
            const mockClose = jest.fn().mockResolvedValue(undefined);

            const mockNewPage = jest.fn().mockResolvedValue({
                setContent: mockSetContent,
                pdf: mockPdf,
            });

            (puppeteer.launch as jest.Mock) = jest.fn().mockResolvedValue({
                newPage: mockNewPage,
                close: mockClose,
            });

            const html = "<html><body><h1>Test</h1></body></html>";
            const outputPath = "output/test.pdf";

            await PdfUtils.generatePdf(html, outputPath);

            expect(puppeteer.launch).toHaveBeenCalledWith(expect.objectContaining({
                headless: true,
                args: expect.arrayContaining(["--no-sandbox", "--disabled-setupid-sandbox"]),
                ignoreDefaultArgs: expect.arrayContaining(["--disable-extensions"]),
                executablePath: "/usr/bin/chromium-browser",
            }));
            expect(mockNewPage).toHaveBeenCalled();
            expect(mockSetContent).toHaveBeenCalledWith(html, { waitUntil: "networkidle0" });
            expect(mockPdf).toHaveBeenCalledWith(expect.objectContaining({
                path: "output/test.pdf",
                printBackground: true,
            }));
            expect(mockClose).toHaveBeenCalled();
        });

        it("should throw a PuppeteerError when PDF generation fails", async ():Promise<void> => {
            (puppeteer.launch as jest.Mock) = jest.fn().mockRejectedValue(new Error("Launch failed"));

            const html = "<html><body><h1>Test</h1></body></html>";
            const outputPath = "output/test.pdf";

            await expect(PdfUtils.generatePdf(html, outputPath)).rejects.toThrow(
                new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, "Error generating PDF: Launch failed")
            );
        });
    });

    describe("savePdf", ():void => {
        it("should save PDF successfully", async ():Promise<void>  => {
            const mockEnsureDir = jest.fn().mockResolvedValue(undefined);
            const mockGeneratePdf = jest.fn().mockResolvedValue(undefined);
            (fsExtra.ensureDir as jest.Mock) = mockEnsureDir;
            PdfUtils.generatePdf = mockGeneratePdf;

            const html = "<html><body><h1>Test</h1></body></html>";
            const filename = "test.pdf";
            const outputDir:string = path.resolve(__dirname, "../../../public/certificates");

            const result = await PdfUtils.savePdf(html, filename, outputDir);

            expect(fsExtra.ensureDir).toHaveBeenCalledWith(outputDir);
            expect(mockGeneratePdf).toHaveBeenCalledWith(html, path.join(outputDir, filename));
            expect(result).toEqual({
                outputPath: path.join(outputDir, filename),
                staticPath: `/certificates/${filename}`,
            });
        });

        it("should throw a PuppeteerError when saving PDF fails", async ():Promise<void>  => {
            (fsExtra.ensureDir as jest.Mock) = jest.fn().mockRejectedValue(new Error("Directory error"));

            const html = "<html><body><h1>Test</h1></body></html>";
            const filename = "test.pdf";
            const outputDir:string = path.resolve(__dirname, "../../../public/certificates");

            await expect(PdfUtils.savePdf(html, filename, outputDir)).rejects.toThrow(
                new PuppeteerError(PuppeteerError.PDF_GENERATION_FAILED, "Error generating PDF: Directory error")
            );
        });
    });
});
