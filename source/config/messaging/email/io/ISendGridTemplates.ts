import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";

export const SendGridTemplates: Record<any, any> = {
    [Actions.ONBOARD_CUSTOMER]: {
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
    }
};
