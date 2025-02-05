import { InstantiationError } from "@errors/InstantiationError";
import { ImageGeneratorImpl } from "@modules/location-service/services/template/generator/impl/ImageGeneratorImpl";
import fsExtra from "fs-extra";
import sharp from "sharp";
import {TemplateError} from "@errors/TemplateError";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import {RenderCase} from "@modules/location-service/services/template/generator/io/IGenerator";

const logger: pino.Logger = createLogger(module);

jest.mock("@modules/location-service/services/template/generator/impl/PDFGeneratorImpl", () => ({
    PDFGeneratorImpl: {
        getInstance: jest.fn(),
    },
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

jest.mock("sharp");
jest.mock("fs-extra");

describe("ImageGeneratorImpl", ():void => {
    let imageGenerator: ImageGeneratorImpl;
    const url = "https://example.com";
    const mockTextX = 50;
    const mockTextY = 100;
    const mockTextInputSize= 200;
    const mockFontSize = 16;
    const mockQrCodeBuffer: Buffer = Buffer.from("mock-qr-code");
    const mockOutputPath = "/path/to/output/image.jpeg";
    const mockTemplatePath = "mock-template-path";
    const mockContent = "mockContent";
    const mockRenderCase = RenderCase.QR_AND_URL;
    const mockWidth = 200;
    const mockHeight = 200;
    const textInputWidth = 200
    const x = 200;
    const y = 200;

    beforeEach(():void => {
        imageGenerator =  ImageGeneratorImpl.getInstance(undefined);
    });

    afterEach(():void => {
        jest.clearAllMocks();
    });

    describe("calculateFontSizeForImage", ():void => {
        const greenBarWidth = 200;
        const charWidthEstimate = 10;
        const expectedFontSize:number = Math.max(8, Math.min(50, (greenBarWidth / (url.length * charWidthEstimate)) * 10)) * 2;
        it("should correctly calculate font size for a given URL and green bar width", (): void => {

            const result:any = (imageGenerator as any).calculateFontSizeForImage(url, greenBarWidth);

            expect(result).toBe(expectedFontSize);
        });
        
        it("should return the minimum font size when calculated value is too small", (): void => {

            const result:any = (imageGenerator as any).calculateFontSizeForImage(url, greenBarWidth);

            expect(result).toBe(expectedFontSize);
        });
    });

    describe("prepareUrlComposite", ():void => {
        it("should correctly prepare URL composite", async (): Promise<void> => {
            const mockImage = {
                metadata: jest.fn().mockResolvedValue({ width: 500, height: 300 }),
            };

            jest.spyOn(imageGenerator as any, "calculateFontSizeForImage").mockReturnValue(mockFontSize);

            const result:any = await (imageGenerator as any).prepareUrlComposite(
                mockImage,
                url,
                mockTextX,
                mockTextY,
                mockTextInputSize,
                mockTextInputSize
            );

            expect(mockImage.metadata).toHaveBeenCalled();
            expect((imageGenerator as any).calculateFontSizeForImage).toHaveBeenCalledWith(url, mockTextInputSize);

            const expectedSvg = `
              <svg xmlns="http://www.w3.org/2000/svg" width="500" height="300">
                <text x="${mockTextX}" y="${mockTextY}" 
                  font-size="${mockFontSize}" fill="white" font-family="Arial">${url}</text>
              </svg>
            `;

            expect(result).toEqual({
                input: Buffer.from(expectedSvg),
                top: 0,
                left: 0,
            });
        });

        it("should throw an error if metadata extraction fails", async (): Promise<void> => {
            const mockImage = {
                metadata: jest.fn().mockRejectedValue(new Error("Metadata error")),
            };

            await expect(
                (imageGenerator as any).prepareUrlComposite(mockImage, "https://example.com", 50, 100, 200)
            ).rejects.toThrow("Metadata error");
        });

    });

    describe("prepareQrComposite", ():void => {
        it("should correctly prepare QR composite", async (): Promise<void> => {
            const mockResizedBuffer:Buffer = Buffer.from("resized-qr-code");

            const mockSharpInstance = {
                resize: jest.fn().mockReturnThis(),
                toBuffer: jest.fn().mockResolvedValue(mockResizedBuffer),
            };

            (sharp as unknown as jest.Mock).mockReturnValue(mockSharpInstance);

            const result:any = await (imageGenerator as any).prepareQrComposite(
                mockQrCodeBuffer,
                mockTextX,
                mockTextY,
                mockTextInputSize,
                mockTextInputSize
            );

            expect(sharp).toHaveBeenCalledWith(mockQrCodeBuffer);
            expect(mockSharpInstance.resize).toHaveBeenCalledWith(mockTextInputSize, mockTextInputSize);
            expect(mockSharpInstance.toBuffer).toHaveBeenCalled();
            expect(result).toEqual({
                input: mockResizedBuffer,
                top: Math.round(mockTextY),
                left: Math.round(mockTextX),
            });
        });

        it("should throw an error if sharp fails", async (): Promise<void> => {
            const error = new Error("Sharp processing failed");

            (sharp as unknown as jest.Mock).mockImplementation(():never => {
                throw error;
            });

            await expect(
                (imageGenerator as any).prepareQrComposite(mockQrCodeBuffer, 10, 20, 100, 200)
            ).rejects.toThrow(error);
        });

    })

    it("should throw error when instantiated directly", ():void => {
        expect(():void => {
            new ImageGeneratorImpl(():void => {}, "jpeg");
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", ():void => {
        const instance:ImageGeneratorImpl = ImageGeneratorImpl.getInstance(undefined);
        expect(instance).toBe(imageGenerator);
    });

    it("should successfully generate an image", async (): Promise<void> => {

        const mockSharpInstance = {
            resize: jest.fn().mockReturnThis(),
            toBuffer: jest.fn().mockResolvedValue(Buffer.from("resized-qr-code")),
            composite: jest.fn().mockReturnThis(),
            toFormat: jest.fn().mockReturnThis(),
            toFile: jest.fn().mockResolvedValue(undefined),
        };

        (sharp as unknown as jest.Mock).mockReturnValue(mockSharpInstance);
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);

        jest.spyOn(imageGenerator as any, "prepareQrComposite").mockResolvedValue({
            input: Buffer.from("mock-qr-code"),
            top: 20,
            left: 10,
        });

        jest.spyOn(imageGenerator as any, "prepareUrlComposite").mockResolvedValue({
            input: Buffer.from("mock-url-content"),
            top: 40,
            left: 30,
        });

        await expect(
            imageGenerator.generate(
                mockOutputPath,
                mockQrCodeBuffer,
                mockContent,
                mockRenderCase,
                x,
                y,
                mockTextX,
                mockTextY,
                mockWidth,
                mockHeight,
                textInputWidth,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(fsExtra.ensureFile).toHaveBeenCalledWith(mockOutputPath);
        expect(sharp).toHaveBeenNthCalledWith(1, `${ImageGeneratorImpl["TEMPLATES_DIRECTORY"]}/${mockTemplatePath}`);
        expect(mockSharpInstance.composite).toHaveBeenCalledWith([
            { input: expect.any(Buffer), top: 20, left: 10 },
            { input: expect.any(Buffer), top: 40, left: 30 },
        ]);
        expect(mockSharpInstance.toFile).toHaveBeenCalledWith(mockOutputPath);
    });

    it("should throw TemplateError if an error occurs", async ():Promise<void> => {

        const mockError = new Error("Mock Sharp Error");
        (sharp as unknown as jest.Mock).mockImplementation(():never => {
            throw mockError;
        });

         await expect(
             imageGenerator.generate(
                 mockOutputPath,
                 mockQrCodeBuffer,
                 mockContent,
                 mockRenderCase,
                 x,
                 y,
                 mockTextX,
                 mockTextY,
                 mockWidth,
                 mockHeight,
                 textInputWidth,
                 mockTemplatePath
             )
    ).rejects.toThrow(TemplateError);

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining("Error generating image template")
        );
    });
});
