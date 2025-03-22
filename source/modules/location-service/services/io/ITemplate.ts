import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import {
    TemplateFormats
} from "@modules/location-service/services/template/generator/io/IGenerator";

export interface ITemplateDefault
{
    template_id: string;
    name: string;
    platform: string;
    file_path: string;
    material_type: string;
    export_format: TemplateFormats;
    locale: string;
    preview_path: string;
    render_case: string;
    text_input_width: number;
    default_x: number;
    default_y: number;
    default_text_x: number;
    default_text_y: number;
    default_width: number;
    default_height: number;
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
    created_at: number;
    updated_at: number;
    template?: ITemplateDefault;
}

export interface ITemplate
{
    x: number;
    y: number;
    text_x: number;
    text_y: number;
    text_input_width: number;
    width: number;
    height: number;
}

export enum TemplateValidationTypes
{
    TEMPLATE_DEFAULT = "TEMPLATE_DEFAULT",
    GENERATED_TEMPLATE = "GENERATED_TEMPLATE"
}

export type TemplateValidation = TemplateValidationTypes | ValidationTypes;
