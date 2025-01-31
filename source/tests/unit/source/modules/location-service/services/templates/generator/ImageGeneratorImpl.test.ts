import { InstantiationError } from "@errors/InstantiationError";
import { ImageGeneratorImpl } from "@modules/location-service/services/template/generator/impl/ImageGeneratorImpl";
import fsExtra from "fs-extra";
import sharp from "sharp";
import {TemplateError} from "@errors/TemplateError";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";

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

    beforeEach(():void => {
        imageGenerator =  ImageGeneratorImpl.getInstance(undefined);

    });

    afterEach(():void => {
        jest.clearAllMocks();
    });


    it("should throw error when instantiated directly", ():void => {
        expect(():void => {
            new ImageGeneratorImpl(():void => {}, "jpeg");
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", ():void => {
        const instance:ImageGeneratorImpl = ImageGeneratorImpl.getInstance(undefined);
        expect(instance).toBe(imageGenerator);
    });

    it("should successfully generate an image", async ():Promise<void> => {
        const mockOutputPath = "/path/to/output/image.jpeg";
        const mockQrCodeBuffer:Buffer = Buffer.from("mock-qr-code");
        const mockTemplatePath = "mock-template-path";
        const mockSharpInstance = {
            resize: jest.fn().mockReturnThis(),
            toBuffer: jest.fn().mockResolvedValue(Buffer.from("resized-qr-code")),
            composite: jest.fn().mockReturnThis(),
            toFormat: jest.fn().mockReturnThis(),
            toFile: jest.fn().mockResolvedValue(undefined),
        };

        (sharp as unknown as jest.Mock).mockReturnValue(mockSharpInstance);
        (fsExtra.ensureFile as jest.Mock).mockResolvedValue(undefined);

        await expect(
            imageGenerator.generate(
                mockOutputPath,
                mockQrCodeBuffer,
                10,
                20,
                100,
                200,
                mockTemplatePath
            )
        ).resolves.not.toThrow();

        expect(fsExtra.ensureFile).toHaveBeenCalledWith(mockOutputPath);
        expect(sharp).toHaveBeenCalledWith(mockQrCodeBuffer);
        expect(mockSharpInstance.resize).toHaveBeenCalledWith(100, 200);
        expect(mockSharpInstance.toBuffer).toHaveBeenCalled();
        expect(sharp).toHaveBeenCalledWith(
            `${ImageGeneratorImpl["TEMPLATES_DIRECTORY"]}/${mockTemplatePath}`
        );
        expect(mockSharpInstance.composite).toHaveBeenCalledWith([
            { input: expect.any(Buffer), top: 20, left: 10 },
        ]);
        expect(mockSharpInstance.toFile).toHaveBeenCalledWith(mockOutputPath);
    });

    it("should throw TemplateError if an error occurs", async ():Promise<void> => {
        const mockOutputPath = "/path/to/output/image.jpeg";
        const mockQrCodeBuffer:Buffer = Buffer.from("mock-qr-code");
        const mockTemplatePath = "mock-template-path";

        const mockError = new Error("Mock Sharp Error");
        (sharp as unknown as jest.Mock).mockImplementation(():never => {
            throw mockError;
        });

        await expect(
            imageGenerator.generate(
                mockOutputPath,
                mockQrCodeBuffer,
                10,
                20,
                100,
                200,
                mockTemplatePath
            )
        ).rejects.toThrow(TemplateError);

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining("Error generating image template")
        );
    });
});
