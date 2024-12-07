import {
    SendGridTemplates
} from "@config/messaging/email/io/ISendGridTemplates";
import {
    Actions
} from "@modules/notification-management-service/messaging/rabbit/io/Actions";

describe("SendGridTemplates", (): void =>
{
    it("should have a template ID for ONBOARD_CUSTOMER action", (): void =>
    {
        expect(SendGridTemplates[Actions.ONBOARD_CUSTOMER]).toBeDefined();
        expect(SendGridTemplates[Actions.ONBOARD_CUSTOMER].templateId).toBe("d-b2449ed44fee42779068a038f6436986");
    });

    it("should not have undefined values for actions", (): void =>
    {
        Object.keys(SendGridTemplates).forEach(action =>
        {
            const template = SendGridTemplates[action];
            expect(template).toBeDefined();
            expect(template.templateId).toBeDefined();
        });
    });

    it("should have the correct templateId for ONBOARD_CUSTOMER", (): void =>
    {
        const expectedTemplateId = "d-b2449ed44fee42779068a038f6436986";
        expect(SendGridTemplates[Actions.ONBOARD_CUSTOMER].templateId).toBe(expectedTemplateId);
    });

    it("should not contain any other unexpected actions", (): void =>
    {
        expect(Object.keys(SendGridTemplates).length).toBe(1);
    });
});
