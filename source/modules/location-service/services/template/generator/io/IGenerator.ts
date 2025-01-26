export interface IWebTemplateGroup
{
    material_type: string;
    name: string;
    formats: Array<{
        format: TemplateFormats;
        preview_path: string;
        generated_path: string;
        qr_code: string;
    }>;
}

export interface IGenerateTemplateGroup
{
    web: IWebTemplateGroup[];
    physical: IWebTemplateGroup[];
}

export enum TemplateFormats
{
    PNG = "png",
    PDF = "pdf",
    JPG = "jpg"
}

export enum RenderCase
{
    URL_ONLY = "URL_ONLY",
    QR_AND_URL = "QR_AND_URL",
    QR_ONLY = "QR_ONLY",
    INVALID = "INVALID"
}

export interface IFontSizeMapping
{
    maxLength: number;
    fontSize: number;
}

export const FontSizeMappings: Array<IFontSizeMapping> = [
    { maxLength: 5, fontSize: 20 },
    { maxLength: 10, fontSize: 18 },
    { maxLength: 15, fontSize: 16 },
    { maxLength: 20, fontSize: 14 },
    { maxLength: 25, fontSize: 12 },
    { maxLength: 30, fontSize: 11 },
    { maxLength: 35, fontSize: 10 },
    { maxLength: 40, fontSize: 9 },
    { maxLength: 45, fontSize: 8 },
    { maxLength: 50, fontSize: 8 }
];

