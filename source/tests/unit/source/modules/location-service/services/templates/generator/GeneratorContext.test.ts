import { InstantiationError } from "@errors/InstantiationError";
import { GeneratorContext } from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import { TemplateFormats } from "@modules/location-service/services/template/generator/io/IGenerator";
import { ImageGeneratorImpl } from "@modules/location-service/services/template/generator/impl/ImageGeneratorImpl";
import { PDFGeneratorImpl } from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import {TemplateError} from "@errors/TemplateError";

jest.mock("@modules/location-service/services/template/generator/impl/ImageGeneratorImpl", () => ({
    ImageGeneratorImpl: {
        getInstance: jest.fn(() => ({
            generate: jest.fn(),
        })),
    },
}));


jest.mock("@modules/location-service/services/template/generator/impl/PDFGeneratorImpl", () => ({
    PDFGeneratorImpl: {
        getInstance: jest.fn(),
    },
}));

describe("GeneratorContext", ():void => {
    let generatorContext: GeneratorContext;

    beforeEach(():void => {
        generatorContext = GeneratorContext.getInstance();

    });

    afterEach(():void => {
        jest.clearAllMocks();
    });


    it("should throw error when instantiated directly", ():void => {
        expect(():void => {
            new GeneratorContext(():void => {});
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", ():void => {
        const instance:GeneratorContext = GeneratorContext.getInstance();
        expect(instance).toBe(generatorContext);
    });

    it("should throw error if unsupported format is passed to setStrategy", ():void => {
        expect(():void => {
            generatorContext.setStrategy("unsupportedFormat" as any);
        }).toThrow(TemplateError);
    });

    it("should set strategy to PDFGeneratorImpl when PDF format is passed", ():void => {
        generatorContext.setStrategy(TemplateFormats.PDF);
        expect(PDFGeneratorImpl.getInstance).toHaveBeenCalled();
    });

    it("should set strategy to ImageGeneratorImpl when PNG format is passed", ():void => {
        generatorContext.setStrategy(TemplateFormats.PNG);
        expect(ImageGeneratorImpl.getInstance).toHaveBeenCalledWith(TemplateFormats.PNG);
    });

    it("should set strategy to ImageGeneratorImpl when JPG format is passed", ():void => {
        generatorContext.setStrategy(TemplateFormats.JPG);
        expect(ImageGeneratorImpl.getInstance).toHaveBeenCalledWith(TemplateFormats.JPG);
    });

    it("should generate template using the appropriate strategy", async ():Promise<void> => {
        const outputPath = "output/path";
        const qrCodeBuffer:Buffer = Buffer.from("qr-code-data");
        const x = 100;
        const y = 150;
        const width = 200;
        const height = 250;
        const templatePath = "template/path";

        jest.spyOn(generatorContext, 'setStrategy');
        const generateMock = jest.fn().mockResolvedValue(undefined);

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock,
        });

        await generatorContext.generateTemplate(
            TemplateFormats.PDF,
            templatePath,
            outputPath,
            qrCodeBuffer,
            x,
            y,
            width,
            height
        );

        expect(generatorContext.setStrategy).toHaveBeenCalledWith(TemplateFormats.PDF);
        expect(generateMock).toHaveBeenCalledWith(
            outputPath,
            qrCodeBuffer,
            x,
            y,
            width,
            height,
            templatePath
        );
    });

    it("should throw TemplateError when generateTemplate fails", async ():Promise<void> => {
        const outputPath = "output/path";
        const qrCodeBuffer:Buffer = Buffer.from("qr-code-data");
        const x = 100;
        const y = 150;
        const width = 200;
        const height = 250;
        const templatePath = "template/path";

        jest.spyOn(generatorContext, 'setStrategy');

        const generateMock = jest.fn().mockRejectedValue(new Error("Generation failed"));

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock,
        });

        await expect(
            generatorContext.generateTemplate(
                TemplateFormats.PDF,
                templatePath,
                outputPath,
                qrCodeBuffer,
                x,
                y,
                width,
                height
            )
        ).rejects.toThrow(TemplateError);
    });
});
