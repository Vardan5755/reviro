import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";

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
