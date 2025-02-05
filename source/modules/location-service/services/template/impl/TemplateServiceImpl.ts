import { IById } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import { GeneratedTemplate } from "@config/db/models/GeneratedTemplate";
import { Template } from "@config/db/models/Template";
import { PostgresManager } from "@config/db/PostgresManager";
import Config from "@config/system-config/Config";
import { IAuthConfig } from "@config/system-config/io/IAuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { TemplateError } from "@errors/TemplateError";
import { ValidationError } from "@errors/ValidationError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    IGenerateTemplate,
    ITemplate,
    ITemplateDefault,
    TemplateValidation,
    TemplateValidationTypes
} from "@modules/location-service/services/io/ITemplate";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    GeneratorContext
} from "@modules/location-service/services/template/generator/impl/GeneratorContext";
import {
    IGenerateTemplateGroup,
    IWebTemplateGroup
} from "@modules/location-service/services/template/generator/io/IGenerator";
import {
    TemplateService
} from "@modules/location-service/services/template/TemplateService";
import {
    TemplateDataValidator
} from "@modules/location-service/services/template/validator/TemplateDataValidator";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import path from "node:path";
import pino from "pino";
import QRCode from "qrcode";
import { FindOptions, Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * Service class for managing locations.
 */
export class TemplateServiceImpl implements TemplateService
{
    /**
     * Directory to save generated templates.
     * @private
     */
    private static readonly TEMPLATES_DIRECTORY: string = path.resolve(__dirname, "../../../../../../public");

    /**
     * Singleton instance of TemplateServiceImpl.
     * @private
     */
    private static instance: TemplateService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new.");
        }
    }

    /**
     * Fetches templates for a location by location ID.
     *
     * @param params - The parameters to use for fetching the templates.
     * @param body - The body of the request.
     * @param options - The options to use for the operation.
     * @returns The fetched templates.
     * @throws ServerError if an error occurs.
     */
    public async fetchByLocationId(params: Partial<IById>, body: Partial<ITemplate> = {}, options: FindOptions = {}): Promise<IGenerateTemplateGroup>
    {
        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        try
        {
            const { location_id, locale = null } = params;

            const location: ILocation = await LocationServiceImpl.getInstance().fetchById({ id: location_id }, {
                ...options,
                attributes: [
                    "location_id",
                    "slug"
                ],
                transaction
            });

            const findOptions: FindOptions = { transaction, ...options };

            if (locale)
            {
                findOptions.where = {
                    ...findOptions.where,
                    locale
                };
            }

            const templates: Template[] = await Template.findAll(findOptions);

            const plainTemplates: ITemplateDefault[] = [];

            for (const row of templates)
            {
                plainTemplates.push(row.toJSON<ITemplateDefault>());
            }

            const generatedTemplates: IGenerateTemplate[] = await Promise.all(
                plainTemplates.map(async (template: ITemplateDefault): Promise<IGenerateTemplate> =>
                {
                    const generatedTemplate: GeneratedTemplate = await GeneratedTemplate.findOne({
                        where: {
                            location_id: location.location_id,
                            template_id: template.template_id
                        },
                        transaction
                    });

                    if (generatedTemplate)
                    {
                        return {
                            ...generatedTemplate.toJSON<IGenerateTemplate>(),
                            template
                        };
                    }

                    const newGeneratedTemplate: IGenerateTemplate = await this.generateTemplateForLocation(location, template, body, transaction);

                    return { ...newGeneratedTemplate, template };
                })
            );

            const {
                web,
                physical
            } = this.groupTemplates(generatedTemplates);

            await transaction.commit();

            return { web, physical };
        }
        catch (error)
        {
            await transaction.rollback();

            const errMessage: string = `Error fetching templates for location: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    private groupTemplates(templates: IGenerateTemplate[]): IGenerateTemplateGroup
    {
        const webTemplates: { [key: string]: IWebTemplateGroup } = {};
        const physicalTemplates: { [key: string]: IWebTemplateGroup } = {};

        templates.forEach((template: IGenerateTemplate): void =>
        {
            const {
                platform,
                material_type,
                name,
                preview_path,
                export_format: format
            } = template.template;

            const groupKey = `${material_type}-${name}`;
            const entry = {
                format,
                preview_path,
                generated_path: template.generated_path,
                qr_code: template.qr_code
            };

            if (platform === "web")
            {
                if (!webTemplates[groupKey])
                {
                    webTemplates[groupKey] = {
                        material_type,
                        name,
                        formats: []
                    };
                }

                webTemplates[groupKey].formats.push(entry);
            }
            else
            {
                if (!physicalTemplates[groupKey])
                {
                    physicalTemplates[groupKey] = {
                        material_type: material_type,
                        name,
                        formats: []
                    };
                }

                physicalTemplates[groupKey].formats.push(entry);
            }
        });

        return {
            web: Object.values(webTemplates),
            physical: Object.values(physicalTemplates)
        };
    }

    /**
     * Generate a template dynamically for a specific location.
     *
     * @param location - The location for which to generate the template.
     * @param templateDefault - The default values for the template.
     * @param overrides - Overrides for the template.
     * @param transaction - The transaction to use for the operation.
     * @private
     */
    private async generateTemplateForLocation(location: ILocation, templateDefault: ITemplateDefault, overrides: Partial<ITemplate>, transaction: Transaction): Promise<IGenerateTemplate>
    {
        try
        {
            const config: IAuthConfig = Config.getInstance().authConfig;

            const qrCodeContent = `${process.env.REVIRO_HOST || config.reviro_host}/heroboard/${location.slug || location.location_id}`;
            const qrCodeBuffer: Buffer = await QRCode.toBuffer(qrCodeContent);

            const filePath: string = `/templates/${location.location_id}-template-${templateDefault.template_id}-${templateDefault.name}-${templateDefault.locale}.${templateDefault.export_format}`;
            const outputPath = `${TemplateServiceImpl.TEMPLATES_DIRECTORY}/${filePath}`;

            const x: number = overrides.x ?? templateDefault.default_x;
            const y: number = overrides.y ?? templateDefault.default_y;
            const text_x: number = overrides.text_x ?? templateDefault.default_text_x;
            const text_y: number = overrides.text_y ?? templateDefault.default_text_y;
            const text_input_width: number = overrides.text_input_width ?? templateDefault.text_input_width;
            const width: number = overrides.width ?? templateDefault.default_width;
            const height: number = overrides.height ?? templateDefault.default_height;

            await GeneratorContext.getInstance().generateTemplate(
                templateDefault.export_format,
                templateDefault.file_path,
                templateDefault.render_case,
                outputPath,
                qrCodeBuffer,
                qrCodeContent,
                x,
                y,
                text_x,
                text_y,
                width,
                height,
                text_input_width
            );

            const generatedTemplate: GeneratedTemplate = await GeneratedTemplate.create({
                location_id: location.location_id,
                template_id: templateDefault.template_id,
                qr_code: qrCodeContent,
                generated_path: filePath
            }, { transaction });

            return <IGenerateTemplate> this.validateOutput(generatedTemplate.toJSON<IGenerateTemplate>(), ValidationTypes.SINGLE);
        }
        catch (error)
        {
            const errMessage: string = `Error generating template for location: ${error.message}`;
            logger.error(errMessage);
            throw new TemplateError(TemplateError.TEMPLATE_GENERATION_FAILED, errMessage);
        }
    }

    /**
     * Gets the singleton instance of LocationBaseRouter.
     *
     * @returns The singleton instance of LocationBaseRouter.
     */
    public static getInstance(): TemplateService
    {
        if (!TemplateServiceImpl.instance)
        {
            TemplateServiceImpl.instance = new TemplateServiceImpl(Enforce);
        }

        return TemplateServiceImpl.instance;
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param location
     * @param type
     */
    public validateOutput(location: {} | {} [], type: TemplateValidation = ValidationTypes.SINGLE): IGenerateTemplate | IGenerateTemplate[] | IPaginatedResult<IGenerateTemplate>
    {
        const validationMethods: Partial<Record<TemplateValidation, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: TemplateDataValidator.outputValidate,
            [TemplateValidationTypes.GENERATED_TEMPLATE]: TemplateDataValidator.generatedTemplateOutputValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](location);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
