import { InstantiationError } from "@errors/InstantiationError";
import {
    PDFGeneratorImpl
} from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import fsExtra from "fs-extra";
import { PDFDocument, PDFImage, PDFPage, rgb } from "pdf-lib";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));
jest.mock("sharp");
jest.mock("fs-extra");

describe("ImageGeneratorImpl", (): void =>
{
    let mockPDFDocument: jest.Mocked<PDFDocument>;
    let mockPDFPage: jest.Mocked<PDFPage>;
    let mockPDFImage: jest.Mocked<PDFImage>;
    const pdfGenerator: PDFGeneratorImpl = PDFGeneratorImpl.getInstance();
    const mockTemplatePath = "template.pdf";
    const mockOutputPath = "/path/to/output.pdf";
    const mockQRCodeBuffer: Buffer = Buffer.from("mock-qr-code");
    const mockQrCodeContent = "qr-content";
    const mockUrlOnly = "URL_ONLY";
    const mockQrAndUrlOnly = "QR_AND_URL";
    const mockQrOnly = "QR_ONLY";
    const mockRenderCase = "render-case";
    const x = 200;
    const y = 200;
    const mockTextX = 100;
    const mockTextY = 100;
    const mockWidth = 200;
    const mockHeight = 200;
    const mockTextInputWidth = 12;
    const testUrl = "https://example.com/test-slug";

    beforeEach((): void =>
    {
        mockPDFPage = {
            drawImage: jest.fn()
        } as any;

        mockPDFImage = {} as any;

        mockPDFDocument = {
            getPages: jest.fn().mockReturnValue([mockPDFPage]),
            embedPng: jest.fn().mockResolvedValue(mockPDFImage),
            save: jest.fn().mockResolvedValue(new Uint8Array([
                1,
                2,
                3
            ]))
        } as any;

        (PDFDocument.load as jest.Mock) = jest.fn().mockResolvedValue(mockPDFDocument);

        jest.clearAllMocks();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw error when instantiated directly", (): void =>
    {
        expect((): void =>
        {
            new PDFGeneratorImpl((): void =>
            {});
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", (): void =>
    {
        const instance: PDFGeneratorImpl = PDFGeneratorImpl.getInstance();
        expect(instance).toBe(pdfGenerator);
    });

    describe("addUrlToPdf", (): void =>
    {
        let mockPage: any;

        beforeEach((): void =>
        {
            mockPage = {
                drawText: jest.fn()
            };
        });

        it("should add URL text to the PDF page", (): void =>
        {
            pdfGenerator["addUrlToPdf"](mockPage, testUrl, 100, 200, mockTextInputWidth);

            expect(mockPage.drawText).toHaveBeenCalledWith(testUrl, {
                x: 100,
                y: 200,
                size: 7,
                color: rgb(1, 1, 1)
            });
        });

        it("should reduce font size in the while loop until the URL fits within the text input width", (): void =>
        {
            const testUrl = "A long URL that should be reduced in size";
            const testTextInputWidth = 150;

            const spy = jest.spyOn(pdfGenerator as any, "calculateFontSizeForPdf").mockReturnValue(20);

            pdfGenerator["addUrlToPdf"](mockPage, testUrl, 100, 200, testTextInputWidth);

            expect(spy).toHaveBeenCalledTimes(1);

            expect(mockPage.drawText).toHaveBeenCalledWith(testUrl, expect.objectContaining({ size: expect.any(Number) }));

            expect(mockPage.drawText).toHaveBeenCalledWith(testUrl, expect.objectContaining({ size: expect.closeTo(8) }));
        });

        it("should handle errors correctly", (): void =>
        {
            jest.spyOn(mockPage, "drawText").mockImplementation((): never =>
            {
                throw new Error("Mock drawText error");
            });

            expect((): void => pdfGenerator["addUrlToPdf"](mockPage, testUrl, 100, 200, mockTextInputWidth)).toThrow("Mock drawText error");
        });
    });

    describe("PDFGeneratorImpl - addQrToPdf", (): void =>
    {
        let mockPdfDoc: jest.Mocked<PDFDocument>;
        let mockPage: jest.Mocked<PDFPage>;
        let mockQrImage: PDFImage;

        beforeEach((): void =>
        {
            mockPage = {
                drawImage: jest.fn()
            } as any;

            mockQrImage = {} as PDFImage;
            mockPdfDoc = {
                embedPng: jest.fn().mockResolvedValue(mockQrImage)
            } as any;
        });

        it("should add QR code image to the PDF page", async (): Promise<void> =>
        {
            const qrCodeBuffer: Buffer = Buffer.from("mock-qr-code");
            const x = 100;
            const y = 200;
            const width = 150;
            const height = 150;

            await pdfGenerator["addQrToPdf"](mockPdfDoc, mockPage, qrCodeBuffer, x, y, width, height);

            expect(mockPdfDoc.embedPng).toHaveBeenCalledWith(qrCodeBuffer);
            expect(mockPage.drawImage).toHaveBeenCalledWith(mockQrImage, {
                x,
                y,
                width,
                height
            });
        });

        it("should handle errors correctly", async (): Promise<void> =>
        {
            const mockError = new Error("Mock embedPng error");

            jest.spyOn(mockPdfDoc, "embedPng").mockRejectedValue(mockError);

            const qrCodeBuffer: Buffer = Buffer.from("mock-qr-code");

            await expect(
                pdfGenerator["addQrToPdf"](mockPdfDoc, mockPage, qrCodeBuffer, 100, 200, 150, 150)
            ).rejects.toThrow(mockError);
        });
    });

    it("should successfully generate a PDF with the QR code", async (): Promise<void> =>
    {
        (fsExtra.readFileSync as jest.Mock).mockReturnValue(Buffer.from("mock-template"));
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);
        (fsExtra.writeFileSync as jest.Mock).mockImplementation((): void =>
        {});

        await expect(
            pdfGenerator.generate(
                mockOutputPath,
                mockQRCodeBuffer,
                mockQrCodeContent,
                mockRenderCase,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                mockTextInputWidth,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(PDFDocument.load).toHaveBeenCalledWith(Buffer.from("mock-template"));

        expect(fsExtra.ensureFile).toHaveBeenCalledWith(mockOutputPath);
        expect(fsExtra.writeFileSync).toHaveBeenCalledWith(mockOutputPath, expect.any(Uint8Array));
    });

    it("should generate a PDF with URL only", async (): Promise<void> =>
    {
        jest.spyOn(PDFGeneratorImpl.prototype as any, "addUrlToPdf").mockImplementation(() =>
        {});

        (fsExtra.readFileSync as jest.Mock).mockReturnValue(Buffer.from("mock-template"));
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);
        (fsExtra.writeFileSync as jest.Mock).mockImplementation((): void =>
        {});

        await expect(
            pdfGenerator.generate(
                mockOutputPath,
                mockQRCodeBuffer,
                mockQrCodeContent,
                mockUrlOnly,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                mockTextInputWidth,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(PDFDocument.load).toHaveBeenCalledWith(Buffer.from("mock-template"));
        expect(PDFGeneratorImpl.prototype["addUrlToPdf"]).toHaveBeenCalledWith(mockPDFPage, "qr-content", 100, 100, mockTextInputWidth);
    });

    it("should generate a PDF with QR and URL", async (): Promise<void> =>
    {
        jest.spyOn(PDFGeneratorImpl.prototype as any, "addUrlToPdf").mockImplementation((): void =>
        {});
        jest.spyOn(PDFGeneratorImpl.prototype as any, "addQrToPdf").mockResolvedValue(undefined);

        (fsExtra.readFileSync as jest.Mock).mockReturnValue(Buffer.from("mock-template"));
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);
        (fsExtra.writeFileSync as jest.Mock).mockImplementation((): void =>
        {});

        await expect(
            pdfGenerator.generate(
                mockOutputPath,
                mockQRCodeBuffer,
                mockQrCodeContent,
                mockQrAndUrlOnly,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                mockTextInputWidth,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(PDFGeneratorImpl.prototype["addQrToPdf"]).toHaveBeenCalledWith(mockPDFDocument, mockPDFPage, mockQRCodeBuffer, 200, 200, 200, 200);
        expect(PDFGeneratorImpl.prototype["addUrlToPdf"]).toHaveBeenCalledWith(mockPDFPage, "qr-content", 100, 100, mockTextInputWidth);
    });

    it("should generate a PDF with QR only", async (): Promise<void> =>
    {
        jest.spyOn(PDFGeneratorImpl.prototype as any, "addQrToPdf").mockResolvedValue(undefined);

        (fsExtra.readFileSync as jest.Mock).mockReturnValue(Buffer.from("mock-template"));
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);
        (fsExtra.writeFileSync as jest.Mock).mockImplementation((): void =>
        {});

        await expect(
            pdfGenerator.generate(
                mockOutputPath,
                mockQRCodeBuffer,
                mockQrCodeContent,
                mockQrOnly,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                mockTextInputWidth,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(PDFGeneratorImpl.prototype["addQrToPdf"]).toHaveBeenCalledWith(mockPDFDocument, mockPDFPage, mockQRCodeBuffer, 200, 200, 200, 200);
    });

    it("should throw an error if something fails", async (): Promise<void> =>
    {
        const mockError = new Error("Mock Error");
        (fsExtra.readFileSync as jest.Mock).mockImplementation((): never =>
        {
            throw mockError;
        });

        await expect(
            pdfGenerator.generate(
                mockOutputPath,
                mockQRCodeBuffer,
                mockQrCodeContent,
                mockQrOnly,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                mockTextInputWidth,
                mockTemplatePath
            )
        ).rejects.toThrow(mockError);
    });
});
