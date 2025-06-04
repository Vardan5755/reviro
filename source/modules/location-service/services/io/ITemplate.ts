import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { TemplateExtension } from "@modules/location-service/services/template/generator/io/IGenerator";

export interface ITemplate
{
    template_id: string;
    name: string;
    platform: string;
    file_path: string;
    material_type: string;
    export_format: TemplateExtension;
    locale?: string;
    render_case: string;
    template_type: string;
    created_at: number;
    updated_at: number;
}

export interface IGenerateTemplate
{
    generated_template_id: string;
    location_id: string;
    template_id: string;
    qr_code: string;
    generated_path: string;
    locale: string;
    created_at: number;
    updated_at: number;
    template?: ITemplate;
}

export interface IGenerateMarketingMaterialsData
{
    location_id: string;
    templates: {
        template: ITemplate;
        fileName: string;
        qrCodeContent: string;
        qrFileName: string;
    }[];
}

export enum TemplateValidationTypes
{
    TEMPLATE_DEFAULT = "TEMPLATE_DEFAULT",
    GENERATED_TEMPLATE = "GENERATED_TEMPLATE"
}

export type TemplateValidation = TemplateValidationTypes | ValidationTypes;
