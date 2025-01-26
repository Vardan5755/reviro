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
    { maxLength: 5, fontSize: 15 },
    { maxLength: 10, fontSize: 13 },
    { maxLength: 15, fontSize: 10 },
    { maxLength: 20, fontSize: 9 },
    { maxLength: 25, fontSize: 8 },
    { maxLength: 30, fontSize: 7 },
    { maxLength: 35, fontSize: 6 },
    { maxLength: 40, fontSize: 5 },
    { maxLength: 45, fontSize: 4 },
    { maxLength: 50, fontSize: 3 }
];

