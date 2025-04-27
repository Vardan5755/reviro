import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById } from "@common/io/ICustomService";
import { GeneratedTemplate } from "@config/db/models/GeneratedTemplate";
import { Template } from "@config/db/models/Template";
import Config from "@config/system-config/Config";
import { IAuthConfig } from "@config/system-config/io/IAuthConfig";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { TemplateError } from "@errors/TemplateError";
import { ValidationError } from "@errors/ValidationError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    IGenerateMarketingMaterialsData,
    IGenerateTemplate,
    ITemplate,
    TemplateValidation,
    TemplateValidationTypes
} from "@modules/location-service/services/io/ITemplate";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    IGenerateTemplateGroup,
    IWebTemplateGroup,
    RenderCase
} from "@modules/location-service/services/template/generator/io/IGenerator";
import { TemplateService } from "@modules/location-service/services/template/TemplateService";
import { QrUtils } from "@utils/image/QrUtils";
import { TemplateDataValidator } from "@modules/location-service/services/template/validator/TemplateDataValidator";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions } from "sequelize";
import { IDirectoryTypes } from "@utils/image/io/IFileUtils";
import { SupportedLocale } from "@common/io/enum/Language";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { IBaseEvent } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";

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
    private static readonly TEMPLATES_DIRECTORY: string = FileUtils.resolveExternalPath(IDirectoryTypes.MOUNTED, "public");

    /**
     * Singleton instance of TemplateServiceImpl.
     * @private
     */
    private static instance: TemplateService;

    /**
     * Redis cache utility instance.
     * @private
     */
    private redisUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param redisUtils - Redis cache utility instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, redisUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new.");
        }

        this.redisUtils = redisUtils;
    }

    /**
     * Fetches templates for a location by location ID.
     *
     * @param params - The parameters to use for fetching the templates.
     * @param options - The options to use for the operation.
     * @returns The fetched templates.
     * @throws ServerError if an error occurs.
     */
    public async fetchByLocationId(params: Partial<IById>, options: FindOptions = {}): Promise<IGenerateTemplateGroup>
    {
        if (process.env.IS_GENERATION_ENABLED === "false")
        {
            return {
                web: [],
                physical: [],
                is_generated: false
            };
        }

        let is_generating: boolean = false;

        const { location_id, locale = SupportedLocale.EN } = params;

        try
        {
            const location: ILocation = await LocationServiceImpl.getInstance().fetchById({ id: location_id }, {
                ...options,
                attributes: [
                    "location_id",
                    "slug"
                ]
            });

            const templates: Template[] = await Template.findAll(options);

            const plainTemplates: ITemplate[] = [];

            for (const row of templates)
            {
                plainTemplates.push(row.toJSON<ITemplate>());
            }

            const generatedTemplates: IGenerateTemplate[] = [];

            const existingGeneratedTemplates: GeneratedTemplate[] = await GeneratedTemplate.findAll({
                where: {
                    location_id: location.location_id,
                    locale
                },
                ...options
            });

            const generatedTemplateMap: Map<string, GeneratedTemplate> = new Map();

            for (const genTemplate of existingGeneratedTemplates)
            {
                generatedTemplateMap.set(genTemplate.template_id, genTemplate);
            }

            for (const template of plainTemplates)
            {
                const existing: GeneratedTemplate = generatedTemplateMap.get(template.template_id);

                if (existing)
                {
                    generatedTemplates.push({
                        ...existing.toJSON<IGenerateTemplate>(),
                        template
                    });
                    continue;
                }

                const redisKey = `template_generation:location:${location.location_id}:template:${template.template_id}:locale:${locale}`;

                const isAlreadyGenerating: boolean = await this.redisUtils.exists(redisKey);

                if (isAlreadyGenerating)
                {
                    is_generating = true;

                    continue;
                }

                await this.redisUtils.put(redisKey, "generating", 2 * 60);

                const newGeneratedTemplate: IGenerateTemplate = await this.generateTemplateForLocation(location, {
                    ...template,
                    locale
                });

                is_generating = true;

                generatedTemplates.push({ ...newGeneratedTemplate, template });
            }

            const {
                web,
                physical
            } = this.groupTemplates(generatedTemplates);

            return { web, physical, is_generated: is_generating };
        }
        catch (error)
        {
            const errMessage: string = `Error fetching templates for location: ${error.message}`;
            logger.error(errMessage);

            await RedisCacheUtils.getInstance().deleteByPrefix(`template_generation:location:${location_id}:template:`);

            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Groups templates by their material type and name.
     *
     * @param templates - The templates to group.
     * @returns The grouped templates.
     * @private
     */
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
                file_path,
                export_format: format
            } = template.template;

            const groupKey = `${material_type}-${name}`;
            const entry = {
                format,
                preview_path: `/assets/${file_path}/preview.png`,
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
     * @param template - The template to generate.
     * @private
     */
    private async generateTemplateForLocation(location: ILocation, template: ITemplate): Promise<IGenerateTemplate>
    {
        try
        {
            const config: IAuthConfig = Config.getInstance().authConfig;

            const qrCodeContent = `${process.env.FRONTEND_HOST || config.frontend_url}/heroboard/${location.slug || location.location_id}`;

            const qrDir: string = `${TemplateServiceImpl.TEMPLATES_DIRECTORY}/template-qrs`;
            const qrFileName: string = `${location.location_id}-${template.name}-${template.locale}.png`;

            const isQrNeeded: boolean = [
                RenderCase.QR_ONLY,
                RenderCase.QR_AND_URL
            ].some((renderCase: RenderCase): boolean => template.render_case === renderCase);

            if (isQrNeeded)
            {
                await QrUtils.generateQRCode(qrDir, qrFileName, qrCodeContent);
            }

            const fileName: string = `${location.location_id}-template-${template.template_id}-${template.name}-${template.locale}`;

            const { queues } = RabbitConfig;

            const event: IBaseEvent<IGenerateMarketingMaterialsData> = {
                eventName: Actions.GENERATE_MARKETING_MATERIAL,
                eventData: {
                    location_id: location.location_id,
                    template,
                    fileName,
                    qrCodeContent,
                    qrFileName
                }
            };

            await RabbitManager.getInstance().publish(event, queues.fileGenerationCommand.exchange, queues.fileGenerationCommand.bindingKey);

            return <IGenerateTemplate> this.validateOutput({
                location_id: location.location_id,
                template_id: template.template_id,
                qr_code: qrCodeContent,
                locale: template.locale,
                generated_path: `/templates/${fileName}.${template.export_format}`
            }, ValidationTypes.SINGLE);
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
            TemplateServiceImpl.instance = new TemplateServiceImpl(Enforce, RedisCacheUtils.getInstance());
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
