import { InstantiationError } from "@errors/InstantiationError";
import { PDFGeneratorImpl } from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import fsExtra from "fs-extra";
import { PDFDocument, PDFPage, PDFImage } from "pdf-lib";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

jest.mock("sharp");
jest.mock("fs-extra");

describe("ImageGeneratorImpl", ():void => {
    let mockPDFDocument: jest.Mocked<PDFDocument>;
    let mockPDFPage: jest.Mocked<PDFPage>;
    let mockPDFImage: jest.Mocked<PDFImage>;

    const mockTemplatePath = "template.pdf";
    const mockOutputPath = "/path/to/output.pdf";
    const mockQRCodeBuffer = Buffer.from("mock-qr-code");

    beforeEach(():void => {
        mockPDFPage = {
            drawImage: jest.fn(),
        } as any;

        mockPDFImage = {} as any;

        mockPDFDocument = {
            getPages: jest.fn().mockReturnValue([mockPDFPage]),
            embedPng: jest.fn().mockResolvedValue(mockPDFImage),
            save: jest.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
        } as any;

        (PDFDocument.load as jest.Mock) = jest.fn().mockResolvedValue(mockPDFDocument);

        jest.clearAllMocks();
    });

    afterEach(():void => {
        jest.clearAllMocks();
    });


    it("should throw error when instantiated directly", ():void => {
        expect(():void => {
            new PDFGeneratorImpl(():void => {});
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", ():void => {
        const pdfGenerator:PDFGeneratorImpl = PDFGeneratorImpl.getInstance()
        const instance:PDFGeneratorImpl = PDFGeneratorImpl.getInstance();
        expect(instance).toBe(pdfGenerator);
    });


    it("should successfully generate a PDF with the QR code", async ():Promise<void> => {
        const mockX = 10;
        const mockY = 20;
        const mockWidth = 100;
        const mockHeight = 200;

        (fsExtra.readFileSync as jest.Mock).mockReturnValue(Buffer.from("mock-template"));
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);
        (fsExtra.writeFileSync as jest.Mock).mockImplementation(():void => {});

        const pdfGenerator:PDFGeneratorImpl = PDFGeneratorImpl.getInstance();
        await expect(
            pdfGenerator.generate(mockOutputPath, mockQRCodeBuffer, mockX, mockY, mockWidth, mockHeight, mockTemplatePath)
        ).resolves.not.toThrow();

        expect(PDFDocument.load).toHaveBeenCalledWith(Buffer.from("mock-template"));

        expect(mockPDFDocument.embedPng).toHaveBeenCalledWith(mockQRCodeBuffer);

        expect(mockPDFPage.drawImage).toHaveBeenCalledWith(mockPDFImage, {
            x: mockX,
            y: mockY,
            width: mockWidth,
            height: mockHeight,
        });

        expect(fsExtra.ensureFile).toHaveBeenCalledWith(mockOutputPath);
        expect(fsExtra.writeFileSync).toHaveBeenCalledWith(mockOutputPath, expect.any(Uint8Array));
    });

    it("should throw an error if something fails", async ():Promise<void> => {
        const mockError = new Error("Mock Error");
        (fsExtra.readFileSync as jest.Mock).mockImplementation(():never => {
            throw mockError;
        });

        const pdfGenerator:PDFGeneratorImpl =  PDFGeneratorImpl.getInstance();
        await expect(
            pdfGenerator.generate(mockOutputPath, mockQRCodeBuffer, 10, 20, 100, 200, mockTemplatePath)
        ).rejects.toThrow(mockError);
    });
});
