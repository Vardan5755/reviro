import {InstantiationError} from "@errors/InstantiationError";
import {GeneratorContext} from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import {TemplateExtension} from "@modules/location-service/services/template/generator/io/IGenerator";
import {PDFGeneratorImpl} from "@modules/location-service/services/template/generator/impl/PDFGeneratorImpl";
import {TemplateError} from "@errors/TemplateError";
import {ITemplate} from "@modules/location-service/services/io/ITemplate";


jest.mock("@modules/location-service/services/template/generator/impl/PDFGeneratorImpl", () => ({
    PDFGeneratorImpl: {
        getInstance: jest.fn()
    }
}));

describe("GeneratorContext", (): void => {
    let generatorContext: GeneratorContext;
    const template: ITemplate = {
        template_id: "template-123",
        name: "My Template",
        platform: "web",
        file_path: "template/path",
        material_type: "paper",
        export_format: TemplateExtension.PDF,
        locale: "en-US",
        render_case: "renderCase",
        template_type: "certificate",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const outputPath = "output/path";
    const qrCodeContent = "qr-code-data";
    const qrFileName = "qr-code.png";
    const browser = undefined;

    beforeEach((): void => {
        generatorContext = GeneratorContext.getInstance();
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw error when instantiated directly", (): void => {
        expect((): void => {
            new GeneratorContext((): void => {
            });
        }).toThrow(InstantiationError);
    });

    it("should allow getting the singleton instance", (): void => {
        const instance: GeneratorContext = GeneratorContext.getInstance();
        expect(instance).toBe(generatorContext);
    });

    it("should set strategy to PDFGeneratorImpl when PDF format is passed", (): void => {
        generatorContext.setStrategy(TemplateExtension.PDF);
        expect(PDFGeneratorImpl.getInstance).toHaveBeenCalled();
    });


    it("should generate template using the appropriate strategy", async (): Promise<void> => {
        jest.spyOn(generatorContext, "setStrategy");
        const generateMock = jest.fn().mockResolvedValue(undefined);

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock
        });

        await generatorContext.generateTemplate(
            template,
            outputPath,
            qrCodeContent,
            qrFileName,
            browser
        );

        expect(generatorContext.setStrategy).toHaveBeenCalledWith(TemplateExtension.PDF);
        expect(generateMock).toHaveBeenCalled();
    });

    it("should throw TemplateError when generateTemplate fails", async (): Promise<void> => {
        jest.spyOn(generatorContext, "setStrategy");

        const generateMock = jest.fn().mockRejectedValue(new Error("Generation failed"));

        (PDFGeneratorImpl.getInstance as jest.Mock).mockReturnValue({
            generate: generateMock
        });

        await expect(
            generatorContext.generateTemplate(
                template,
                outputPath,
                qrCodeContent,
                qrFileName,
                browser
            )
        ).rejects.toThrow(TemplateError);
    });
});
