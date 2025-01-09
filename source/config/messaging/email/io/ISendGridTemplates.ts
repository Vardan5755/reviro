import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";

export const SendGridTemplates: Record<any, any> = {
    [Actions.ONBOARD_CUSTOMER]: {
        subject: "Welcome to the platform",
        templateId: "d-b2449ed44fee42779068a038f6436986"
    },
    [Actions.FORGOT_PASSWORD]: {
        subject: "Reset your password",
        templateId: "d-b2449ed44fee42779068a038f6436986"
    },
    [Actions.SEND_CERTIFICATE]: {
        subject: "You have planed a tree",
        templateId: "d-f667c011f7134d09abced8aa043e2f46"
    }
};
