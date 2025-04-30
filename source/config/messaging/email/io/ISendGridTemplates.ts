import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { SupportedLocale } from "@common/io/enum/Language";
import { DateFormatter } from "@utils/date/DateFormatter";

export const SendGridTemplates: Partial<Record<Actions, Record<string, string>>> = {
    [Actions.ONBOARD_CUSTOMER]: {
        subject: "Welcome to the platform",
        templateId: "d-9d7a4aee21db4648b5f93e16a016118f"
    },
    [Actions.CUSTOMER_SIGN_UP]: {
        subject: "Welcome to the platform",
        templateId: "d-9d7a4aee21db4648b5f93e16a016118f"
    },
    [Actions.FORGOT_PASSWORD]: {
        subject: "Reset your password",
        templateId: "d-9d7a4aee21db4648b5f93e16a016118f"
    },
    [Actions.SEND_CERTIFICATE]: {
        subject: "You have planed a tree",
        templateId: "d-f667c011f7134d09abced8aa043e2f46"
    },
    [Actions.ONBOARD_USER]: {
        subject: "Welcome to the platform",
        templateId: "d-9d7a4aee21db4648b5f93e16a016118f"
    },
    [Actions.SEND_ORDER_FILES_EMAIL]: {
        subject: "Order",
        templateId: "d-34c4ab74837e4b5391685a2b7f829d81"
    }
};

export const CertificateContentMappings: Record<SupportedLocale, Record<string, any>> = {
    [SupportedLocale.EN]: {
        certificateTitle: "Certificate",
        thanksMessage: "Thank you",
        charity_link_url: "https://onetreeplanted.org",
        charity_chunk_1: `We hereby confirm that for your review on ${DateFormatter.formatDate()}, together with Reviro and`,
        charity_chunk_2: "a tree will be planted.",
        charity_link_text: "Onetreeplanted"
    },
    [SupportedLocale.DE]: {
        certificateTitle: "Zertifikat",
        thanksMessage: "Dankeschön",
        charity_link_url: "https://onetreeplanted.org",
        charity_chunk_1: `Hiermit bestätigen wir dir, dass für deine Bewertung am ${DateFormatter.formatDate()} zusammen mit Reviro und`,
        charity_chunk_2: "ein Baum gepflanzt wird.",
        charity_link_text: "Onetreeplanted"
    },
    [SupportedLocale.DE_FORMAL]: {
        certificateTitle: "Zertifikat",
        thanksMessage: "Dankeschön",
        charity_link_url: "https://onetreeplanted.org",
        charity_chunk_1: `Hiermit bestätigen wir Ihnen, dass für Ihre Bewertung am ${DateFormatter.formatDate()} zusammen mit Reviro und`,
        charity_chunk_2: "ein Baum gepflanzt wird.",
        charity_link_text: "Onetreeplanted"
    }
};
