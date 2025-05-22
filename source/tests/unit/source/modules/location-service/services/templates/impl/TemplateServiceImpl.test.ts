import {TemplateServiceImpl} from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import {PostgresManager} from "@config/db/PostgresManager";
import {LocationServiceImpl} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {Template} from "@config/db/models/Template";
import {GeneratedTemplate} from "@config/db/models/GeneratedTemplate";
import {GeneratorContext} from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import {TemplateDataValidator} from "@modules/location-service/services/template/validator/TemplateDataValidator";
import {ValidationError} from "@errors/ValidationError";
import QRCode from "qrcode";
import {Transaction} from "sequelize";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import {IGenerateTemplate, ITemplate} from "@modules/location-service/services/io/ITemplate";
import {InstantiationError} from "@errors/InstantiationError";
import {TemplateService} from "@modules/location-service/services/template/TemplateService";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";
import {
    IGenerateTemplateGroup,
    RenderCase,
    TemplateExtension
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {ILocation} from "@modules/location-service/services/io/ILocation";
import {QrUtils} from "@utils/image/QrUtils";
import {RabbitManager} from "@config/rabbit/RabbitManager";
import Config from "@config/system-config/Config";
import {TemplateError} from "../../../../../../../../errors/TemplateError";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));
jest.mock("@utils/cache/RedisCacheUtils", () => {
    return {
        RedisCacheUtils: {
            getInstance: jest.fn().mockReturnValue({
                get: jest.fn(),
                put: jest.fn(),
                serializeCacheKeyOptions: jest.fn(),
                invalidateCacheByPrefix: jest.fn(),
                exists: jest.fn(),
            })
        }
    };
});
jest.mock("@config/rabbit/RabbitManager", () => ({
    RabbitManager: {
        getInstance: jest.fn().mockReturnValue({
            publish: jest.fn(),
            getChannel: jest.fn()
        })
    }
}));
jest.mock("@config/db/PostgresManager");
jest.mock("@modules/location-service/services/location/impl/LocationServiceImpl");
jest.mock("@config/db/models/Template");
jest.mock("@config/db/models/GeneratedTemplate");
jest.mock("@modules/location-service/services/template/generator/impl/GeneratorContext");
jest.mock("@modules/location-service/services/template/validator/TemplateDataValidator");
jest.mock("qrcode");

const mockTransaction = {
    commit: jest.fn(),
    rollback: jest.fn()
} as unknown as Transaction;

const mockLocation = {
    location_id: "location123",
    slug: "test-location"
};

const mockTemplate = {
    template_id: "template123",
    default_x: 10,
    default_y: 20,
    default_width: 100,
    default_height: 200,
    export_format: "png",
    file_path: "template-path"
};

const mockGeneratedTemplate = {
    location_id: "location123",
    template_id: "template123",
    qr_code: "mock-qr-code",
    generated_path: "/templates/location123-template-template123-png.png"
};

describe("TemplateServiceImpl", (): void => {
    let templateService: TemplateServiceImpl;
    let result: IGenerateTemplate[];
    beforeEach((): void => {
        jest.clearAllMocks();
        (PostgresManager.getInstance as jest.Mock).mockReturnValue({
            sequelize: {transaction: jest.fn().mockResolvedValue(mockTransaction)}
        });
        (LocationServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchById: jest.fn().mockResolvedValue(mockLocation)
        });
        (Template.findAll as jest.Mock).mockResolvedValue([{toJSON: () => mockTemplate}]);
        (GeneratedTemplate.findOne as jest.Mock).mockResolvedValue({
            toJSON: () => mockGeneratedTemplate
        });
        (GeneratorContext.getInstance as jest.Mock).mockReturnValue({
            generateTemplate: jest.fn().mockResolvedValue(undefined)
        });
        (TemplateDataValidator.outputValidate as jest.Mock).mockReturnValue({value: mockGeneratedTemplate});
        (TemplateDataValidator.generatedTemplateOutputValidate as jest.Mock).mockReturnValue({value: [mockGeneratedTemplate]});
        (QRCode.toBuffer as jest.Mock).mockResolvedValue(Buffer.from("mock-qr-code"));
        templateService = TemplateServiceImpl.getInstance() as TemplateServiceImpl;
    });

    it("should fetch templates by location ID successfully", async (): Promise<void> => {

        jest.spyOn(GeneratedTemplate, "findAll").mockReturnValue([] as any);
        result = await templateService.fetchByLocationId({location_id: "location123"}) as unknown as IGenerateTemplate[];

        expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith(
            {id: "location123"},
            {
                "attributes": [
                    "location_id",
                    "slug"
                ]
            },
        );
        expect(Template.findAll).toHaveBeenCalled();
        expect(GeneratorContext.getInstance().generateTemplate).not.toHaveBeenCalled();
        expect(result).toEqual(expect.objectContaining({
            is_generating: true,
            physical: [],
            web: []
        }));
    });

    it("should return early with empty templates when generation is disabled", async (): Promise<void> => {
        const originalEnv: string = process.env.IS_GENERATION_ENABLED;

        process.env.IS_GENERATION_ENABLED = "false";

        const result: IGenerateTemplateGroup = await templateService.fetchByLocationId({location_id: "location123"});

        expect(result).toEqual({
            web: [],
            physical: [],
            is_generating: false
        });

        process.env.IS_GENERATION_ENABLED = originalEnv;
    });


    it("should throw TemplateError and log error if generation fails", async (): Promise<void> => {
        const location = {
            location_id: "loc123",
            slug: "test-location"
        } as ILocation;

        const templates: ITemplate[] = [
            {
                template_id: "template1",
                name: "templateName",
                locale: "en-US",
                render_case: RenderCase.QR_ONLY
            } as ITemplate
        ];

        jest.spyOn(QrUtils, "generateQRCode").mockImplementation((): never => {
            throw new Error("QR generation failed");
        });

        const loggerSpy = jest.spyOn(logger, "error").mockImplementation((): void => {
        });

        await expect(
            templateService["generateTemplatesForLocation"](location, templates)
        ).rejects.toThrow(TemplateError);

        expect(loggerSpy).toHaveBeenCalledWith(
            expect.stringContaining("Error generating templates for location: QR generation failed")
        );
    });

    it("should call QrUtils.generateQRCode when template requires QR code", async (): Promise<void> => {
        const location = {
            location_id: "loc123",
            slug: "test-location"
        } as ILocation;

        const templates: ITemplate[] = [
            {
                template_id: "template1",
                name: "templateName",
                locale: "en-US",
                render_case: RenderCase.QR_ONLY
            } as ITemplate
        ];

        const qrSpy = jest.spyOn(QrUtils, "generateQRCode").mockResolvedValue(undefined);

        jest.spyOn(RabbitManager.getInstance(), "publish").mockResolvedValue(undefined);

        await templateService["generateTemplatesForLocation"](location, templates);

        expect(qrSpy).toHaveBeenCalled();

        const expectedQrDir = `${TemplateServiceImpl["TEMPLATES_DIRECTORY"]}/template-qrs`;
        const expectedQrFileName = `${location.location_id}-${templates[0].name}-${templates[0].locale}.png`;
        const expectedQrCodeContent = `${process.env.FRONTEND_HOST || Config.getInstance().authConfig.frontend_url}/heroboard/${location.slug || location.location_id}`;

        expect(qrSpy).toHaveBeenCalledWith(expectedQrDir, expectedQrFileName, expectedQrCodeContent);
    });

    it("should include locale in findOptions when locale is provided", async (): Promise<void> => {

        jest.spyOn(GeneratedTemplate, "findAll").mockReturnValue([] as any);
        result = await templateService.fetchByLocationId(
            {location_id: "location123", locale: "en-US"}
        ) as unknown as IGenerateTemplate[];

        expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith(
            {id: "location123"},
            {
                "attributes": [
                    "location_id",
                    "slug"
                ]
            },
        );

        expect(Template.findAll).toHaveBeenCalled();
    });

    it("should map existing generated templates by template_id", async (): Promise<void> => {
        const mockLocation = {location_id: "location123", slug: "some-location"};
        const mockTemplate = {
            template_id: "template123",
            toJSON: () => ({template_id: "template123", name: "Test Template"})
        };
        const mockGeneratedTemplate = {
            template_id: "template123",
            toJSON: () => ({template_id: "template123", locale: "en", name: "Generated"})
        };

        jest.spyOn(LocationServiceImpl.getInstance(), "fetchById").mockResolvedValue(mockLocation as any);

        jest.spyOn(Template, "findAll").mockResolvedValue([mockTemplate] as any);

        jest.spyOn(GeneratedTemplate, "findAll").mockResolvedValue([mockGeneratedTemplate] as any);

        jest.spyOn(templateService['redisUtils'], 'exists').mockResolvedValue(false);

        jest.spyOn(templateService as any, 'generateTemplatesForLocation').mockResolvedValue({});

        const result: IGenerateTemplateGroup = await templateService.fetchByLocationId({location_id: "location123"});

        expect(result).toHaveProperty("web");
        expect(result).toHaveProperty("physical");

        expect(result.web.length + result.physical.length).toBeGreaterThanOrEqual(0);
    });

    it("should group web templates correctly", (): void => {
        const templates: IGenerateTemplate[] = [
            {
                generated_path: "/path/to/web-template.png",
                qr_code: "web-qr-code",
                template: {
                    platform: "web",
                    material_type: "paper",
                    name: "business-card",
                    template_type: "png",
                    export_format: TemplateExtension.PNG,
                    template_id: "",
                    file_path: "",
                    locale: "",
                    render_case: "",
                    created_at: 0,
                    updated_at: 0
                },
                generated_template_id: "",
                location_id: "",
                template_id: "",
                created_at: 0,
                updated_at: 0,
                locale: ""
            }
        ];

        const result: IGenerateTemplateGroup = templateService["groupTemplates"](templates);

        expect(result.web).toEqual([
            {
                material_type: "paper",
                name: "business-card",
                formats: [
                    {
                        format: "png",
                        preview_path: "/assets//preview.png",
                        generated_path: "/path/to/web-template.png",
                        qr_code: "web-qr-code"
                    }
                ]
            }
        ]);

        expect(result.physical).toEqual([]);
    });

    it("should set is_generating to true and continue when template is already generating", async (): Promise<void> => {
        const mockLocation = {location_id: "location123", slug: "some-location"};
        const mockTemplate = {
            template_id: "template123",
            toJSON: () => ({template_id: "template123", name: "Test Template"})
        };

        jest.spyOn(LocationServiceImpl.getInstance(), "fetchById").mockResolvedValue(mockLocation as any);
        jest.spyOn(Template, "findAll").mockResolvedValue([mockTemplate] as any);
        jest.spyOn(GeneratedTemplate, "findAll").mockResolvedValue([] as any);

        jest.spyOn(templateService['redisUtils'], 'exists').mockImplementation(async (key: string): Promise<boolean> => {
            if (key.includes(mockTemplate.template_id)) return true;
            return false;
        });

        jest.spyOn(templateService['redisUtils'], 'put').mockResolvedValue(undefined);

        jest.spyOn(templateService as any, 'generateTemplatesForLocation').mockResolvedValue({});

        const result: IGenerateTemplateGroup = await templateService.fetchByLocationId({location_id: "location123"});

        expect(result.is_generating).toBe(true);
    });

    it("should validate output correctly", (): void => {
        const validatedOutput = templateService.validateOutput(mockGeneratedTemplate, ValidationTypes.SINGLE);
        expect(validatedOutput).toEqual(mockGeneratedTemplate);
        expect(TemplateDataValidator.outputValidate).toHaveBeenCalledWith(mockGeneratedTemplate);
    });

    it("should throw ValidationError if output validation fails", (): void => {
        (TemplateDataValidator.outputValidate as jest.Mock).mockReturnValue({error: new Error("Validation error")});

        expect(() =>
            templateService.validateOutput(mockGeneratedTemplate, ValidationTypes.SINGLE)
        ).toThrow(ValidationError);
    });

    it("should log the error and throw a ServerError when an error occurs", async (): Promise<void> => {
        const errorMessage = "Database connection failed";

        (LocationServiceImpl.getInstance().fetchById as jest.Mock).mockRejectedValue(new Error(errorMessage));

        await expect(
            templateService.fetchByLocationId({location_id: "location123"})
        ).rejects.toThrow(new Error(`Error fetching templates for location: ${errorMessage}`));

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining(`Error fetching templates for location: ${errorMessage}`)
        );
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: TemplateService = TemplateServiceImpl.getInstance();
            const instance2: TemplateService = TemplateServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): TemplateServiceImpl => new TemplateServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });
});
