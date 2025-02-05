import { TemplateServiceImpl } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { PostgresManager } from "@config/db/PostgresManager";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Template } from "@config/db/models/Template";
import { GeneratedTemplate } from "@config/db/models/GeneratedTemplate";
import { GeneratorContext } from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import { TemplateDataValidator } from "@modules/location-service/services/template/validator/TemplateDataValidator";
import { ValidationError } from "@errors/ValidationError";
import { ServerError } from "@errors/ServerError";
import QRCode from "qrcode";
import { Transaction } from "sequelize";
import {ValidationTypes} from "@common/io/ResponseTypes";
import {IGenerateTemplate} from "@modules/location-service/services/io/ITemplate";
import {InstantiationError} from "@errors/InstantiationError";
import {TemplateService} from "@modules/location-service/services/template/TemplateService";
import {TemplateError} from "@errors/TemplateError";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import {
    TemplateFormats
} from "../../../../../../../../modules/location-service/services/template/generator/io/IGenerator";

const logger: pino.Logger = createLogger(module);

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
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
    rollback: jest.fn(),
} as unknown as Transaction;

const mockLocation = {
    location_id: "location123",
    slug: "test-location",
};

const mockTemplate = {
    template_id: "template123",
    default_x: 10,
    default_y: 20,
    default_width: 100,
    default_height: 200,
    export_format: "png",
    file_path: "template-path",
};

const mockGeneratedTemplate = {
    location_id: "location123",
    template_id: "template123",
    qr_code: "mock-qr-code",
    generated_path: "/templates/location123-template-template123-png.png",
};

describe("TemplateServiceImpl", ():void => {
    let templateService: TemplateServiceImpl;

    beforeEach(():void => {
        jest.clearAllMocks();
        (PostgresManager.getInstance as jest.Mock).mockReturnValue({
            sequelize: { transaction: jest.fn().mockResolvedValue(mockTransaction) },
        });
        (LocationServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchById: jest.fn().mockResolvedValue(mockLocation),
        });
        (Template.findAll as jest.Mock).mockResolvedValue([{ toJSON: () => mockTemplate }]);
        (GeneratedTemplate.findOne as jest.Mock).mockResolvedValue({
            toJSON: () => mockGeneratedTemplate,
        });
        (GeneratorContext.getInstance as jest.Mock).mockReturnValue({
            generateTemplate: jest.fn().mockResolvedValue(undefined),
        });
        (TemplateDataValidator.outputValidate as jest.Mock).mockReturnValue({ value: mockGeneratedTemplate });
        (TemplateDataValidator.generatedTemplateOutputValidate as jest.Mock).mockReturnValue({ value: [mockGeneratedTemplate] });
        (QRCode.toBuffer as jest.Mock).mockResolvedValue(Buffer.from("mock-qr-code"));
        templateService = TemplateServiceImpl.getInstance() as TemplateServiceImpl;
    });

    it("should fetch templates by location ID successfully", async ():Promise<void> => {
        const result:IGenerateTemplate[]  = await templateService.fetchByLocationId({ location_id: "location123" }) as unknown as IGenerateTemplate[];

        expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith(
            { id: "location123" },
            expect.objectContaining({ attributes: expect.any(Array), transaction: mockTransaction })
        );
        expect(Template.findAll).toHaveBeenCalledWith({ transaction: mockTransaction });
        expect(GeneratedTemplate.findOne).toHaveBeenCalled();
        expect(GeneratorContext.getInstance().generateTemplate).not.toHaveBeenCalled();
        expect(mockTransaction.commit).toHaveBeenCalled();
        expect(result).toEqual(expect.objectContaining({
            physical: expect.arrayContaining([
                expect.objectContaining({
                    formats: expect.arrayContaining([
                        expect.objectContaining({
                            format: "png",
                            generated_path: "/templates/location123-template-template123-png.png",
                            qr_code: "mock-qr-code",
                        }),
                    ]),
                }),
            ]),
        }));
    });

    it("should include locale in findOptions when locale is provided", async (): Promise<void> => {
        const result: IGenerateTemplate[] = await templateService.fetchByLocationId(
            { location_id: "location123", locale: "en-US" }
        ) as unknown as IGenerateTemplate[];

        expect(LocationServiceImpl.getInstance().fetchById).toHaveBeenCalledWith(
            { id: "location123" },
            expect.objectContaining({ attributes: expect.any(Array), transaction: mockTransaction })
        );

        expect(Template.findAll).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ locale: "en-US" })
            })
        );

        expect(result).toEqual(expect.objectContaining({
            physical: expect.arrayContaining([
                expect.objectContaining({
                    formats: expect.arrayContaining([
                        expect.objectContaining({
                            format: "png",
                            generated_path: "/templates/location123-template-template123-png.png",
                            qr_code: "mock-qr-code",
                        }),
                    ]),
                }),
            ]),
        }));
    });

    it("should group web templates correctly", () => {
        const templates: IGenerateTemplate[] = [
            {
                generated_path: "/path/to/web-template.png",
                qr_code: "web-qr-code",
                template: {
                    platform: "web",
                    material_type: "paper",
                    name: "business-card",
                    preview_path: "/preview/web-template.png",
                    export_format: TemplateFormats.PNG,
                    template_id: "",
                    file_path: "",
                    locale: "",
                    render_case: "",
                    text_input_width: 0,
                    default_x: 0,
                    default_y: 0,
                    default_text_x: 0,
                    default_text_y: 0,
                    default_width: 0,
                    default_height: 0,
                    created_at: 0,
                    updated_at: 0
                },
                generated_template_id: "",
                location_id: "",
                template_id: "",
                created_at: 0,
                updated_at: 0
            }
        ];

        const result = templateService["groupTemplates"](templates);

        expect(result.web).toEqual([
            {
                material_type: "paper",
                name: "business-card",
                formats: [
                    {
                        format: "png",
                        preview_path: "/preview/web-template.png",
                        generated_path: "/path/to/web-template.png",
                        qr_code: "web-qr-code"
                    }
                ]
            }
        ]);

        expect(result.physical).toEqual([]);
    });

    it("should log the error and throw a TemplateError when an error occurs", async ():Promise<void> => {
        const mockLocation = { location_id: "123", slug: "test-slug" } as any;
        const mockTemplateDefault = {
            template_id: "template-1",
            export_format: "pdf",
            default_x: 0,
            default_y: 0,
            default_width: 100,
            default_height: 100,
            file_path: "default-file-path"
        } as any;
        const mockOverrides = { x: 10, y: 20 } as any;

        (QRCode.toBuffer as jest.Mock).mockRejectedValue(new Error("QR Code generation failed"));


        await expect(
            templateService["generateTemplateForLocation"](mockLocation, mockTemplateDefault, mockOverrides, mockTransaction)
        ).rejects.toThrow(TemplateError);

        expect(logger.error).toHaveBeenCalledWith(
            expect.stringContaining("Error generating template for location: QR Code generation failed")
        );
    });

    it("should generate a new template if none exists", async ():Promise<void> => {
        (GeneratedTemplate.findOne as jest.Mock).mockResolvedValue(null);
        (GeneratedTemplate.create as jest.Mock).mockResolvedValue({ toJSON: () => mockGeneratedTemplate });

        const result:IGenerateTemplate = await templateService.fetchByLocationId({location_id: "location123"}) as unknown as IGenerateTemplate;

        expect(GeneratorContext.getInstance().generateTemplate).toHaveBeenCalled();
        expect(GeneratedTemplate.create).toHaveBeenCalledWith(
            {
                location_id: "location123",
                template_id: "template123",
                qr_code:  "reviro.co/heroboard/test-location",
                generated_path: "/templates/location123-template-template123-png.png",
            },
            { transaction: mockTransaction }
        );
        expect(mockTransaction.commit).toHaveBeenCalled();
        expect(result).toEqual(expect.objectContaining({
            physical: expect.arrayContaining([
                expect.objectContaining({
                    formats: expect.arrayContaining([
                        expect.objectContaining({
                            format: "png",
                            generated_path: "/templates/location123-template-template123-png.png",
                            qr_code: "mock-qr-code",
                        }),
                    ]),
                }),
            ]),
        }));
    });

    it("should throw ServerError if an error occurs during fetching", async ():Promise<void> => {
        (LocationServiceImpl.getInstance().fetchById as jest.Mock).mockRejectedValue(new Error("Fetch error"));

        await expect(
            templateService.fetchByLocationId({ location_id: "location123" })
        ).rejects.toThrow(ServerError);

        expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it("should validate output correctly", ():void => {
        const validatedOutput = templateService.validateOutput(mockGeneratedTemplate, ValidationTypes.SINGLE);
        expect(validatedOutput).toEqual(mockGeneratedTemplate);
        expect(TemplateDataValidator.outputValidate).toHaveBeenCalledWith(mockGeneratedTemplate);
    });

    it("should throw ValidationError if output validation fails", ():void => {
        (TemplateDataValidator.outputValidate as jest.Mock).mockReturnValue({ error: new Error("Validation error") });

        expect(() =>
            templateService.validateOutput(mockGeneratedTemplate, ValidationTypes.SINGLE)
        ).toThrow(ValidationError);
    });

    describe('getInstance', (): void =>
    {
        it('should return the same instance', (): void =>
        {
            const instance1: TemplateService = TemplateServiceImpl.getInstance();
            const instance2: TemplateService = TemplateServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it('should throw an error if instantiated directly', (): void =>
        {
            expect((): TemplateServiceImpl => new TemplateServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

});
