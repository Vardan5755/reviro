import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";

export const SendGridTemplates: Record<any, any> = {
    [Actions.ONBOARD_CUSTOMER]: {
        templateId: "d-b2449ed44fee42779068a038f6436986"
    },
    [Actions.FORGOT_PASSWORD]: {
        templateId: "d-b2449ed44fee42779068a038f6436986"
    }
};
