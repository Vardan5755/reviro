import { EmailDataValidator } from "@modules/notification-service/messaging/email/validator/EmailDataValidator";
import { ValidationResult } from "joi";

describe("EmailDataValidator", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("validateSendEmailBody", (): void =>
    {
        it("should validate correctly when data is valid", (): void =>
        {
            const validData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                data: { key: "value" }
            };

            const validationResult: ValidationResult = EmailDataValidator.validateSendEmailBody(validData);

            expect(validationResult).toBeDefined();
        });

        it("should return validation error when data is invalid", (): void =>
        {
            const invalidData = {
                from: "invalid-email",
                to: "recipient@example.com",
                subject: "",
                data: null
            };

            const validationResult: ValidationResult = EmailDataValidator.validateSendEmailBody(invalidData);

            expect(validationResult.error).toBeDefined();
            expect(validationResult.error.details[0].message).toContain("\"from\" must be a valid email");
        });
    });
});
