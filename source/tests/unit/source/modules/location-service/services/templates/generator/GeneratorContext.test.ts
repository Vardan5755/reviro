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
    const templateFormat = TemplateFormats.PDF;
    const templatePath = "template/path"
    const renderCase = "renderCase";
    const outputPath = "output/path";
    const qrCodeBuffer:Buffer = Buffer.from("qr-code-data");
    const qrCodeContent = "qr-code-data";
    const x = 200;
    const y = 250;
    const textX = 12;
    const textY = 12;
    const width = 200;
    const height = 200;
    const textInputWidth = 11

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

        jest.spyOn(generatorContext, 'setStrategy');
        const generateMock = jest.fn().mockResolvedValue(undefined);

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock,
        });

        await generatorContext.generateTemplate(
            templateFormat,
            templatePath,
            renderCase,
            outputPath,
            qrCodeBuffer,
            qrCodeContent,
            x,
            y,
            textX,
            textY,
            width,
            height,
            textInputWidth,
        );

        expect(generatorContext.setStrategy).toHaveBeenCalledWith(TemplateFormats.PDF);
        expect(generateMock).toHaveBeenCalled( );
    });

    describe("getFontSizeBasedOnSlug", (): void => {
        const slug = "shortSlug";
        it("should return the correct font size when isImage is true", (): void => {
            const fontSize:number = GeneratorContext.getFontSizeBasedOnSlug(slug, true);
            const expectedFontSize:number = 9 * 5;
            expect(fontSize).toBe(expectedFontSize * 2);
        });


        it("should return the correct font size when isImage is false", (): void => {
            const fontSize:number = GeneratorContext.getFontSizeBasedOnSlug(slug, false);
            const expectedFontSize = 9;
            expect(fontSize).toBe(expectedFontSize * 2);
        });
    });

    it("should throw TemplateError when generateTemplate fails", async ():Promise<void> => {

        jest.spyOn(generatorContext, 'setStrategy');

        const generateMock = jest.fn().mockRejectedValue(new Error("Generation failed"));

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock,
        });

        await expect(
            generatorContext.generateTemplate(
                templateFormat,
                templatePath,
                renderCase,
                outputPath,
                qrCodeBuffer,
                qrCodeContent,
                x,
                y,
                textX,
                textY,
                width,
                height,
                textInputWidth,
            )
        ).rejects.toThrow(TemplateError);
    });
});
