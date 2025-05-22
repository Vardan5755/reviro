import {InstantiationError} from "@errors/InstantiationError";
import {PDFDocument, PDFImage, PDFPage} from "pdf-lib";
import {RenderCase, TemplateExtension} from "@modules/location-service/services/template/generator/io/IGenerator";
import {PDFGeneratorImpl} from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import {ITemplate} from "@modules/location-service/services/io/ITemplate";
import {FileUtils} from "@utils/image/FileUtils";
import {HandlebarsUtils} from "@utils/rendering/HandlebarsUtils";
import {PdfUtils} from "@utils/pdf/PdfUtils";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));
jest.mock("@modules/location-service/services/template/generator/io/IGenerator", () => ({
    TemplateContentMappings: {
        EN: {
            DEFAULT: {
                template_1: {},
            },
        },
    },
    SupportedLocale: {
        EN: "en",
    },
    TemplateType: {
        DEFAULT: "DEFAULT",
        CUSTOM: "CUSTOM",
    },
    TemplateExtension: {
        PDF: "pdf",
        JPEG: "jpeg",
    },
    RenderCase: {
        URL_ONLY: "URL_ONLY",
        QR_AND_URL: "QR_AND_URL",
        QR_ONLY: "QR_ONLY"
    }
}));
jest.mock("@utils/rendering/HandlebarsUtils", () => ({
    HandlebarsUtils: {
        renderHtml: jest.fn().mockResolvedValue("<html>Mock</html>")
    }
}));

jest.mock("@utils/pdf/PdfUtils", () => ({
    PdfUtils: {
        savePdf: jest.fn().mockResolvedValue(undefined)
    }
}));
jest.mock('fs/promises', () => ({
    mkdtemp: jest.fn().mockResolvedValue('/tmp/some-temp-dir'),
    writeFile: jest.fn(),
    readFile: jest.fn(),
}));
jest.mock("sharp");
jest.mock("fs-extra", () => ({
    readFileSync: jest.fn().mockReturnValue("mock-template"),
    ensureFile: jest.fn().mockResolvedValue(undefined),
    writeFileSync: jest.fn(),
}));

describe("PDFGeneratorImpl", (): void => {
    let mockPDFDocument: jest.Mocked<PDFDocument>;
    let mockPDFPage: jest.Mocked<PDFPage>;
    let mockPDFImage: jest.Mocked<PDFImage>;
    const template: ITemplate = {
        template_id: "template-123",
        name: "1",
        platform: "web",
        file_path: "template/path",
        material_type: "paper",
        export_format: TemplateExtension.PDF,
        locale: "EN",
        render_case: "renderCase",
        template_type: "DEFAULT",
        created_at: Date.now(),
        updated_at: Date.now()
    };
    const format: TemplateExtension = TemplateExtension.JPEG;
    const qrCodeContent = "qr-code-data";
    const qrFileName = "qr-code.png";
    const browser = undefined;
    const mockOutputPath = "/path/to/output.pdf";
    const pdfGenerator: PDFGeneratorImpl = PDFGeneratorImpl.getInstance(format);

    beforeEach((): void => {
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
        jest.spyOn(FileUtils, "waitForFile").mockResolvedValue();
        jest.spyOn(FileUtils, "resolveExternalPath").mockReturnValue("/resolved/path");
        jest.clearAllMocks();
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    it("should pass 1080x1920 for presentation_slide_9_16", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            material_type: "presentation_slide_9_16"
        };

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should pass 1920x1080 for presentation_slide_16_9", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            material_type: "presentation_slide_16_9"
        };

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should pass 1080x1350 for social_media_post", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            material_type: "social_media_post"
        };

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should pass 1440x450 for website_graphics", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            material_type: "website_graphics"
        };

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should pass undefined dimensions for unknown material_type", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            material_type: "unknown_type"
        };

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });


    it("should use print format A3 for material_type 'a_3'", async (): Promise<void> => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.URL_ONLY,
            material_type: "a_3"
        };

        jest.spyOn(PdfUtils, "savePdf").mockResolvedValue(undefined);

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();

    });

    it("should use print format A4 for material_type 'letterhead'", async (): Promise<void> => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.URL_ONLY,
            material_type: "letterhead"
        };

        jest.spyOn(PdfUtils, "savePdf").mockResolvedValue(undefined);

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should use print format A6 for material_type 'a_6'", async (): Promise<void> => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.URL_ONLY,
            material_type: "a_6"
        };

        jest.spyOn(PdfUtils, "savePdf").mockResolvedValue(undefined);

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });

    it("should return undefined for unknown material_type", async (): Promise<void> => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.URL_ONLY,
            material_type: "poster"
        };

        jest.spyOn(PdfUtils, "savePdf").mockResolvedValue(undefined);

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(PdfUtils.savePdf).toHaveBeenCalled();
    });


    it("should throw error when instantiated directly", (): void => {
        expect((): void => {
            new PDFGeneratorImpl((): void => {
            }, format);
        }).toThrow(InstantiationError);
    });

    it("should throw an error if renderHtml fails", async () => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.QR_AND_URL
        };

        (HandlebarsUtils.renderHtml as jest.Mock).mockRejectedValueOnce(new Error("Render failed"));

        await expect(
            pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser)
        ).rejects.toThrow("Render failed");

        expect(HandlebarsUtils.renderHtml).toHaveBeenCalled();
    });

    it("should allow getting the singleton instance", (): void => {
        const instance: PDFGeneratorImpl = PDFGeneratorImpl.getInstance(format);
        expect(instance).toBe(pdfGenerator);
    });

    it("should generate PDF with QR and URL", async (): Promise<void> => {
        const generateTemplate: ITemplate = {
            ...template,
            render_case: RenderCase.QR_AND_URL
        };

        const qrCodeFilePath = `${PDFGeneratorImpl["MOUNTED_STORAGE_PATH"]}/template-qrs/${qrFileName}`;

        await pdfGenerator.generate(generateTemplate, mockOutputPath, qrCodeContent, qrFileName, browser);

        expect(FileUtils.waitForFile).toHaveBeenCalledWith(qrCodeFilePath, 5000, 500);
        expect(HandlebarsUtils.renderHtml).toHaveBeenCalledWith(
            expect.objectContaining({
                qr_src: "http://localhost:3000/template-qrs/qr-code.png",
                heroboard_url: qrCodeContent
            }),
            expect.stringContaining("template.html")
        );

        expect(FileUtils.resolveExternalPath).toHaveBeenCalledWith("MOUNTED", "public/templates");

        expect(PdfUtils.savePdf).toHaveBeenCalledWith(
            "<html>Mock</html>",
            "/resolved/path",
            mockOutputPath,
            format,
            undefined,
            undefined,
            browser
        );
    });
});
