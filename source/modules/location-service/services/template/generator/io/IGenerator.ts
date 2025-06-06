import { SupportedLocale } from "@common/io/enum/Language";

export interface IWebTemplateGroup
{
    material_type: string;
    name: string;
    formats: Array<{
        format: TemplateExtension;
        preview_path: string;
        generated_path: string;
        qr_code: string;
    }>;
}

export interface IGenerateTemplateGroup
{
    web: IWebTemplateGroup[];
    physical: IWebTemplateGroup[];
    is_generating?: boolean;
}

export enum TemplateExtension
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

export enum TemplateType
{
    DEFAULT = "DEFAULT",
    CUSTOM = "CUSTOM",
}

export const TemplateContentMappings: Record<SupportedLocale, Record<string, any>> = {
    [SupportedLocale.EN]: {
        [TemplateType.DEFAULT]: {
            template_1: {
                title: "Plant a Tree & Grow a Future with",
                title_label: "your review",
                step_1: "Scan the QR-Code",
                step_2: "Leave",
                step_2_label: "your Feedback",
                step_3: "We plant a tree",
                footer: "For every received review, we automatically donate the corresponding amount needed to plant a tree",
                letter_text: "Every review helps plant a",
                letter_text_label: "tree",
                step_1_custom_business_card: "Scan the QR-Code",
                step_2_custom_business_card: "Write a review",
                step_3_custom_business_card: "A tree gets planted",
                step_1_custom_social_media_story: "Click the",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Write how you",
                step_2_label_custom_social_media_story: "like our service",
                step_3_custom_social_media_story: "We",
                step_3_label_custom_social_media_story: "plant a Tree",
                step_3_label_2_custom_social_media_story: "in your name!"
            },
            template_2: {
                title: "Leave a review & plant a",
                title_custom_social_media_story: "YOUR REVIEW PLANTS A",
                title_label_custom_social_media_story: "TREE !",
                here_is_the_link: "Here is the link:",
                title_label: "tree!",
                step_1: "Scan the",
                step_1_label: "QR-Code",
                step_2: "Write a",
                step_2_label: "review",
                step_3_label: "A tree",
                step_3: "gets",
                step_3_label_2: "planted",
                letter_text: "Every review helps plant a",
                letter_text_label: "tree",
                step_1_custom_business_card: "Scan the QR-Code",
                step_2_custom_business_card: "Write a review",
                step_3_custom_business_card: "A tree gets planted",
                step_1_custom_social_media_story: "Click the",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Write how you",
                step_2_label_custom_social_media_story: "like our service",
                step_3_custom_social_media_story: "We",
                step_3_label_custom_social_media_story: "plant a Tree",
                step_3_label_2_custom_social_media_story: "in your name!"
            },
            template_3: {
                title: "Leave a review & plant a tree!",
                description: "In partnership with Reviro, we planet a tree for every review-helping to grow a greener planet",
                step_1_custom_business_card: "Scan the QR-Code",
                step_2_custom_business_card: "Write a review",
                step_3_custom_business_card: "A tree gets planted",
                step_1_custom_social_media_story: "Click the",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Write how you",
                step_2_label_custom_social_media_story: "like our service",
                step_3_custom_social_media_story: "We",
                step_3_label_custom_social_media_story: "plant a Tree",
                step_3_label_2_custom_social_media_story: "in your name!",
                letter_text: "Every review helps plant a",
                letter_text_label: "tree"
            },
            template_4: {
                title: "One Tree Planted",
                description: "For every review we receive!",
                step_1: "Scan the QR-Code to join our movement!",
                step_1_custom_business_card: "Scan the QR-Code",
                step_2_custom_business_card: "Write a review",
                step_3_custom_business_card: "A tree gets planted",
                step_1_custom_social_media_story: "Click the",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Write how you",
                step_2_label_custom_social_media_story: "like our service",
                step_3_custom_social_media_story: "We",
                step_3_label_custom_social_media_story: "plant a Tree",
                step_3_label_2_custom_social_media_story: "in your name!",
                scan_qr: "Scan the QR-Code to join our movement!",
                letter_text: "Every review helps plant a",
                letter_text_label: "tree"
            },
            template_5: {
                title: "Become an ecological hero and contribute to a better future!",
                step_1: "Scan the QR-Code",
                description: "Scan the QR-Code",
                letter_text: "Every review helps plant a",
                letter_text_label: "tree",
                step_1_custom_social_media_story: "Click the",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Write how you",
                step_2_label_custom_social_media_story: "like our service",
                step_3_custom_social_media_story: "We",
                step_3_label_custom_social_media_story: "plant a Tree",
                step_3_label_2_custom_social_media_story: "in your name!"
            }
        },
        [TemplateType.CUSTOM]: {
            template_1: {
                title: "Plant a Tree & Grow a Future with",
                title_label: "your review",
                step_1: "Scan the QR-Code",
                step_2: "Leave",
                step_2_label: "your Feedback",
                step_3: "We plant a tree"
            },
            template_2: {
                title: "Leave a review & plant a",
                title_label: "tree!",
                description: "Every piece of feedback you leave helps plant a real tree in\n" +
                    "regions that need it most-thanks to our partnership with\n" +
                    "Reviro. You become part of a global reforestation movement.\n" +
                    "Your review fuels vital project that restore habitats, protect wildlife, and empower local communities. Together, we’re growing a greener tomorrow\n",
                step_1: "Scan the",
                step_1_label: "QR-Code",
                step_2: "Write a",
                step_2_label: "review",
                step_3: "gets",
                step_3_label: "A tree",
                step_3_label_2: "planted"
            },
            template_3: {
                title: "Leave a review & plant a tree!",
                description: "By leaving a review, you’re helping to restore forests in areas that need them most.\n" +
                        "Through our partnership with Reviro, every piece of feedback directly funds the planting of a new tree-supporting\n" +
                        "biodiversity, stabilizing local ecosystems, and offering new opportunities  for communities. It’s a simple step with a global impact. Just scan the QR code, share your thoughts, and watch as your voice turns into thriving green spaces around the world. Whether you’re praising a great service or suggesting how we can do better, your words will help grow new life, enhance air quality, and champion a healthier planet for generations to come. Join us in making sustainability a reality, one review at a time.",
                step_1: "Scan the QR-Code",
                step_2: "Leave",
                step_2_label: "your Feedback",
                step_3: "We plant a tree"
            },
            template_4: {
                title: "One Tree Planted",
                subtitle: "For every review we receive!",
                description: "Reforesting Our Planet, One Review at a Time Every piece of feedback you leave helps plant  a real tree in regions that need it most-thanks to our partnership with Reviro. By simple scanning the QR code and sharing your experience, you become part pf a global reforestation movement. Your review fuels vital project that restore habitats, protect wildlife, and empower local communities. Together, we’er growing a greener tomorrow-one review, one review, one tree, one future. Scan now to join us! ",
                scan_qr: "Scan the QR-Code to join our movement!"
            }
        }
    },
    [SupportedLocale.DE]: {
        [TemplateType.DEFAULT]: {
            template_1: {
                title: "Pflanze einen Baum & gestalte die Zukunft mit",
                title_label: "deiner Bewertung",
                step_1: "Scanne den QR-Code",
                step_2: "Hinterlasse",
                step_2_label: "dein Feedback",
                step_3: "Wir pflanzen einen Baum",
                footer: "Für jede erhaltene Bewertung spenden wir automatisch den Betrag, der benötigt wird, um einen Baum zu pflanzen",
                letter_text: "Jede Bewertung hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scanne den QR-Code",
                step_2_custom_business_card: "Schreibe eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicke auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreibe, wie du",
                step_2_label_custom_social_media_story: "unseren Service findest",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in deinem Namen!"
            },
            template_2: {
                title: "Hinterlasse eine Bewertung & pflanze einen",
                title_label: "Baum!",
                title_custom_social_media_story: "DEINE BEWERTUNG PFLANZT EINEN",
                title_label_custom_social_media_story: "BAUM!",
                here_is_the_link: "Hier ist der Link:",
                step_1: "Scanne den",
                step_1_label: "QR-Code",
                step_2: "Schreibe eine",
                step_2_label: "Bewertung",
                step_3_label: "Ein Baum",
                step_3: "wird",
                step_3_label_2: "gepflanzt",
                letter_text: "Jede Bewertung hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scanne den QR-Code",
                step_2_custom_business_card: "Schreibe eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicke auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreibe, wie du",
                step_2_label_custom_social_media_story: "unseren Service findest",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in deinem Namen!"
            },
            template_3: {
                title: "Hinterlasse eine Bewertung & pflanze einen Baum!",
                description: "In Zusammenarbeit mit Reviro pflanzen wir für jede Bewertung einen Baum – für eine grünere Zukunft",
                letter_text: "Jede Bewertung hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scanne den QR-Code",
                step_2_custom_business_card: "Schreibe eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicke auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreibe, wie du",
                step_2_label_custom_social_media_story: "unseren Service findest",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in deinem Namen!"
            },
            template_4: {
                title: "Ein Baum gepflanzt",
                description: "Für jede erhaltene Bewertung!",
                step_1: "Scanne den QR-Code und sei Teil unserer Bewegung!",
                letter_text: "Jede Bewertung hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scanne den QR-Code",
                step_2_custom_business_card: "Schreibe eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicke auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreibe, wie du",
                step_2_label_custom_social_media_story: "unseren Service findest",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in deinem Namen!"
            },
            template_5: {
                title: "Werde ein ökologischer Held und gestalte eine bessere Zukunft!",
                step_1: "Scanne den QR-Code",
                description: "Scanne den QR-Code",
                letter_text: "Jede Bewertung hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scanne den QR-Code",
                step_2_custom_business_card: "Schreibe eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicke auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreibe, wie du",
                step_2_label_custom_social_media_story: "unseren Service findest",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in deinem Namen!"
            }
        },
        [TemplateType.CUSTOM]: {
            template_1: {
                title: "Pflanze einen Baum & wachse in die Zukunft mit",
                title_label: "deiner Bewertung",
                step_1: "Scanne den QR-Code",
                step_2: "Hinterlasse",
                step_2_label: "dein Feedback",
                step_3: "Wir pflanzen einen Baum"
            },
            template_2: {
                title: "Hinterlasse eine Bewertung & pflanze einen",
                title_label: "Baum!",
                description: "Jedes Feedback, das du hinterlässt, hilft dabei, einen echten Baum in Regionen zu pflanzen,\n" +
                    "die ihn am dringendsten brauchen – dank unserer Partnerschaft mit\n" +
                    "Reviro. Du wirst Teil einer weltweiten Aufforstungsbewegung.\n" +
                    "Deine Bewertung unterstützt wichtige Projekte, die Lebensräume wiederherstellen, Wildtiere schützen und lokale Gemeinschaften stärken. Zusammen wachsen wir einer grüneren Zukunft entgegen.\n",
                step_1: "Scanne den",
                step_1_label: "QR-Code",
                step_2: "Schreibe eine",
                step_2_label: "Bewertung",
                step_3: "Es wird",
                step_3_label: "ein Baum",
                step_3_label_2: "gepflanzt"
            },
            template_3: {
                title: "Hinterlasse eine Bewertung & pflanze einen Baum!",
                description: "Mit deiner Bewertung hilfst du, Wälder in dringend benötigten Regionen wiederherzustellen.\n" +
                    "Dank unserer Partnerschaft mit Reviro finanziert jedes Feedback direkt das Pflanzen neuer Bäume –\n" +
                    "für mehr Biodiversität, stabile Ökosysteme und neue Chancen für lokale Gemeinschaften.\n" +
                    "Ein einfacher Schritt mit globaler Wirkung: Scanne einfach den QR-Code, teile deine Gedanken und sieh zu, wie deine Stimme grüne Lebensräume auf der ganzen Welt entstehen lässt.\n" +
                    "Ob Lob für großartigen Service oder Verbesserungsvorschläge – deine Worte tragen dazu bei, neue Lebensräume zu schaffen, die Luftqualität zu verbessern und eine gesündere Umwelt für kommende Generationen zu fördern.\n" +
                    "Mach mit und gestalte Nachhaltigkeit – eine Bewertung nach der anderen.",
                step_1: "Scanne den QR-Code",
                step_2: "Hinterlasse",
                step_2_label: "dein Feedback",
                step_3: "Wir pflanzen einen Baum"
            },
            template_4: {
                title: "Ein Baum Gepflanzt",
                subtitle: "Für jede Bewertung, die wir erhalten!",
                description: "Wiederaufforstung unseres Planeten, eine Bewertung nach der anderen.\n" +
                    "Jedes Feedback, das du gibst, hilft dabei, einen echten Baum in dringend benötigten Regionen zu pflanzen –\n" +
                    "dank unserer Partnerschaft mit Reviro. Durch einfaches Scannen des QR-Codes und Teilen deiner Erfahrung\n" +
                    "wirst du Teil einer globalen Aufforstungsbewegung.\n" +
                    "Deine Bewertung unterstützt wichtige Projekte, die Lebensräume wiederherstellen, Wildtiere schützen und lokale Gemeinschaften stärken.\n" +
                    "Gemeinsam gestalten wir eine grünere Zukunft – eine Bewertung, ein Baum, eine Zukunft.\n" +
                    "Scanne jetzt und sei dabei!",
                scan_qr: "Scanne den QR-Code und sei Teil unserer Bewegung!"
            }
        }
    },
    [SupportedLocale.DE_FORMAL]: {
        [TemplateType.DEFAULT]: {
            template_1: {
                title: "Pflanzen Sie einen Baum & gestalten Sie die Zukunft mit",
                title_label: "Ihrer Bewertung",
                step_1: "Scannen Sie den QR-Code",
                step_2: "Hinterlassen Sie",
                step_2_label: "Ihr Feedback",
                step_3: "Wir pflanzen einen Baum",
                footer: "Für jede erhaltene Bewertung spenden wir automatisch den Betrag, der benötigt wird, um einen Baum zu pflanzen",
                letter_text: "Jede Ihrer Bewertungen hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scannen Sie den QR-Code",
                step_2_custom_business_card: "Schreiben Sie eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicken Sie auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreiben Sie, wie Sie",
                step_2_label_custom_social_media_story: "unseren Service finden",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in Ihrem Namen!"
            },
            template_2: {
                title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen",
                title_label: "Baum!",
                title_custom_social_media_story: "IHRE BEWERTUNG PFLANZT EINEN",
                title_label_custom_social_media_story: "BAUM!",
                here_is_the_link: "Hier ist der Link:",
                step_1: "Scannen Sie den",
                step_1_label: "QR-Code",
                step_2: "Schreiben Sie eine",
                step_2_label: "Bewertung",
                step_3_label: "Ein Baum",
                step_3: "wird",
                step_3_label_2: "gepflanzt",
                letter_text: "Jede Ihrer Bewertungen hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scannen Sie den QR-Code",
                step_2_custom_business_card: "Schreiben Sie eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicken Sie auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreiben Sie, wie Sie",
                step_2_label_custom_social_media_story: "unseren Service finden",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in Ihrem Namen!"
            },
            template_3: {
                title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen Baum!",
                description: "In Zusammenarbeit mit Reviro pflanzen wir für jede Bewertung einen Baum – für eine grünere Zukunft",
                letter_text: "Jede Ihrer Bewertungen hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scannen Sie den QR-Code",
                step_2_custom_business_card: "Schreiben Sie eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicken Sie auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreiben Sie, wie Sie",
                step_2_label_custom_social_media_story: "unseren Service finden",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in Ihrem Namen!"
            },
            template_4: {
                title: "Ein Baum gepflanzt",
                description: "Für jede erhaltene Bewertung!",
                step_1: "Scannen Sie den QR-Code und werden Sie Teil unserer Bewegung!",
                letter_text: "Jede Ihrer Bewertungen hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scannen Sie den QR-Code",
                step_2_custom_business_card: "Schreiben Sie eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicken Sie auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreiben Sie, wie Sie",
                step_2_label_custom_social_media_story: "unseren Service finden",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in Ihrem Namen!"
            },
            template_5: {
                title: "Werden Sie ein ökologischer Held und gestalten Sie eine bessere Zukunft!",
                step_1: "Scannen Sie den QR-Code",
                description: "Scannen Sie den QR-Code",
                letter_text: "Jede Ihrer Bewertungen hilft, einen",
                letter_text_label: "Baum zu pflanzen",
                step_1_custom_business_card: "Scannen Sie den QR-Code",
                step_2_custom_business_card: "Schreiben Sie eine Bewertung",
                step_3_custom_business_card: "Ein Baum wird gepflanzt",
                step_1_custom_social_media_story: "Klicken Sie auf den",
                step_1_label_custom_social_media_story: "LINK",
                step_2_custom_social_media_story: "Schreiben Sie, wie Sie",
                step_2_label_custom_social_media_story: "unseren Service finden",
                step_3_custom_social_media_story: "Wir",
                step_3_label_custom_social_media_story: "pflanzen einen Baum",
                step_3_label_2_custom_social_media_story: "in Ihrem Namen!"
            }
        },
        [TemplateType.CUSTOM]: {
            template_1: {
                title: "Pflanzen Sie einen Baum & gestalten Sie die Zukunft mit",
                title_label: "Ihrer Bewertung",
                step_1: "Scannen Sie den QR-Code",
                step_2: "Hinterlassen Sie",
                step_2_label: "Ihr Feedback",
                step_3: "Wir pflanzen einen Baum"
            },
            template_2: {
                title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen",
                title_label: "Baum!",
                description: "Jedes Feedback, das Sie hinterlassen, hilft dabei, einen echten Baum in Regionen zu pflanzen,\n" +
                    "die ihn am dringendsten benötigen – dank unserer Partnerschaft mit\n" +
                    "Reviro. Sie werden Teil einer weltweiten Aufforstungsbewegung.\n" +
                    "Ihre Bewertung unterstützt wichtige Projekte, die Lebensräume wiederherstellen, Wildtiere schützen und lokale Gemeinschaften stärken. Gemeinsam gestalten wir eine grünere Zukunft.\n",
                step_1: "Scannen Sie den",
                step_1_label: "QR-Code",
                step_2: "Schreiben Sie eine",
                step_2_label: "Bewertung",
                step_3: "Es wird",
                step_3_label: "ein Baum",
                step_3_label_2: "gepflanzt"
            },
            template_3: {
                title: "Hinterlassen Sie eine Bewertung & pflanzen Sie einen Baum!",
                description: "Mit Ihrer Bewertung helfen Sie, Wälder in dringend benötigten Regionen wiederherzustellen.\n" +
                    "Dank unserer Partnerschaft mit Reviro finanziert jedes Feedback direkt das Pflanzen neuer Bäume –\n" +
                    "für mehr Biodiversität, stabilere Ökosysteme und neue Chancen für lokale Gemeinschaften.\n" +
                    "Ein einfacher Schritt mit globaler Wirkung: Scannen Sie einfach den QR-Code, teilen Sie Ihre Gedanken und sehen Sie zu, wie Ihre Stimme grüne Lebensräume auf der ganzen Welt entstehen lässt.\n" +
                    "Ob Lob für großartigen Service oder Verbesserungsvorschläge – Ihre Worte tragen dazu bei, neue Lebensräume zu schaffen, die Luftqualität zu verbessern und eine gesündere Umwelt für kommende Generationen zu fördern.\n" +
                    "Schließen Sie sich uns an und gestalten Sie Nachhaltigkeit – eine Bewertung nach der anderen.",
                step_1: "Scannen Sie den QR-Code",
                step_2: "Hinterlassen Sie",
                step_2_label: "Ihr Feedback",
                step_3: "Wir pflanzen einen Baum"
            },
            template_4: {
                title: "Ein Baum Gepflanzt",
                subtitle: "Für jede Bewertung, die wir erhalten!",
                description: "Wiederaufforstung unseres Planeten – eine Bewertung nach der anderen.\n" +
                    "Jedes Feedback, das Sie geben, hilft dabei, einen echten Baum in dringend benötigten Regionen zu pflanzen –\n" +
                    "dank unserer Partnerschaft mit Reviro. Durch einfaches Scannen des QR-Codes und Teilen Ihrer Erfahrung\n" +
                    "werden Sie Teil einer globalen Aufforstungsbewegung.\n" +
                    "Ihre Bewertung unterstützt wichtige Projekte, die Lebensräume wiederherstellen, Wildtiere schützen und lokale Gemeinschaften stärken.\n" +
                    "Gemeinsam gestalten wir eine grünere Zukunft – eine Bewertung, ein Baum, eine Zukunft.\n" +
                    "Scannen Sie jetzt und machen Sie mit!",
                scan_qr: "Scannen Sie den QR-Code und schließen Sie sich unserer Bewegung an!"
            }
        }
    }
};
