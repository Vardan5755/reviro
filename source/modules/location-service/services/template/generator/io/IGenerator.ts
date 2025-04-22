import { SupportedLocale } from "@common/io/enum/Language";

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
    JPEG = "jpeg"
}

export type ImageTemplateType = "png" | "jpeg";

export type PdfFormatType =
    | "A0"
    | "A1"
    | "A2"
    | "A3"
    | "A4"
    | "A5"
    | "A6"
    | "A7"
    | "A8"
    | "A9"
    | "B0"
    | "B1"
    | "B10"
    | "B2"
    | "B3"
    | "B4"
    | "B5"
    | "B6"
    | "B7"
    | "B8"
    | "B9"
    | "C5E"
    | "Comm10E"
    | "DLE"
    | "Executive"
    | "Folio"
    | "Ledger"
    | "Legal"
    | "Letter"
    | "Tabloid"
    | undefined;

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

export const TemplateContentMappings: Record<SupportedLocale, Record<string, any>> = {
    [SupportedLocale.EN]: {
        template_1: {
            title: "Plant a Tree & Grow a Future with",
            title_label: "your review",
            step_1: "Scan the QR-Code",
            step_2: "Leave",
            step_2_label: "your Feedback",
            step_3: "We plant a tree",
            footer: "For every received review, we automatically donate the corresponding amount needed to plant a tree"
        },
        template_2: {
            title: "Leave a review & plant a",
            title_label: "tree!",
            step_1: "Scan the",
            step_1_label: "QR-Code",
            step_2: "Write a",
            step_2_label: "review",
            step_3_label: "A tree",
            step_3: "gets",
            step_3_label_2: "planted"
        },
        template_3: {
            title: "Leave a review & plant a tree!",
            description: "In internship with Reviro, we planet a tree for every review-helping to grow a greener planet"
        },
        template_4: {
            title: "One Tree Planted",
            description: "For every review we receive!",
            step_1: "Scan the QR-Code to join our movement!"
        },
        template_5: {
            title: "Become an ecological hero and contribute to a better future!",
            step_1: "Scan the QR-Code"
        }
    },
    [SupportedLocale.DE]: {
        template_1: {
            title: "Pflanze einen Baum & gestalte die Zukunft mit",
            title_label: "deiner Bewertung",
            step_1: "Scanne den QR-Code",
            step_2: "Hinterlasse",
            step_2_label: "dein Feedback",
            step_3: "Wir pflanzen einen Baum",
            footer: "Für jede erhaltene Bewertung spenden wir automatisch den Betrag, der benötigt wird, um einen Baum zu pflanzen"
        },
        template_2: {
            title: "Hinterlasse eine Bewertung & pflanze einen",
            title_label: "Baum!",
            step_1: "Scanne den",
            step_1_label: "QR-Code",
            step_2: "Schreibe eine",
            step_2_label: "Bewertung",
            step_3_label: "Ein Baum",
            step_3: "wird",
            step_3_label_2: "gepflanzt"
        },
        template_3: {
            title: "Hinterlasse eine Bewertung & pflanze einen Baum!",
            description: "In Zusammenarbeit mit Reviro pflanzen wir für jede Bewertung einen Baum – für eine grünere Zukunft"
        },
        template_4: {
            title: "Ein Baum gepflanzt",
            description: "Für jede erhaltene Bewertung!",
            step_1: "Scanne den QR-Code und sei Teil unserer Bewegung!"
        },
        template_5: {
            title: "Werde ein ökologischer Held und gestalte eine bessere Zukunft!",
            step_1: "Scanne den QR-Code"
        }
    },
    [SupportedLocale.DE_FORMAL]: {
        template_1: {
            title: "Pflanzen Sie einen Baum & gestalten Sie die Zukunft mit",
            title_label: "Ihrer Bewertung",
            step_1: "Scannen Sie den QR-Code",
            step_2: "Hinterlassen Sie",
            step_2_label: "Ihr Feedback",
            step_3: "Wir pflanzen einen Baum",
            footer: "Für jede erhaltene Bewertung spenden wir automatisch den Betrag, der benötigt wird, um einen Baum zu pflanzen"
        },
        template_2: {
            title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen",
            title_label: "Baum!",
            step_1: "Scannen Sie den",
            step_1_label: "QR-Code",
            step_2: "Schreiben Sie eine",
            step_2_label: "Bewertung",
            step_3_label: "Ein Baum",
            step_3: "wird",
            step_3_label_2: "gepflanzt"
        },
        template_3: {
            title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen Baum!",
            description: "In Zusammenarbeit mit Reviro pflanzen wir für jede Bewertung einen Baum – für eine grünere Zukunft"
        },
        template_4: {
            title: "Ein Baum gepflanzt",
            description: "Für jede erhaltene Bewertung!",
            step_1: "Scannen Sie den QR-Code und werden Sie Teil unserer Bewegung!"
        },
        template_5: {
            title: "Werden Sie ein ökologischer Held und gestalten Sie eine bessere Zukunft!",
            step_1: "Scannen Sie den QR-Code"
        }
    }
};
