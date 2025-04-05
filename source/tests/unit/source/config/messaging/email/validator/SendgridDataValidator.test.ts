import {SendgridDataValidator} from "@config/messaging/email/validator/SendgridDataValidator";
import {Actions} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {ValidationResult} from "joi";
import {setupValidator} from "@utils/validator/SetupValidator";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: jest.fn((data: any, schema: any, allowUnknown = true): any => schema.validate(data, {allowUnknown}))
}));

describe("SendgridDataValidator", (): void => {
    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("validateSendOnboardingEmailBody", (): void => {
        it("should validate successfully with valid data", (): void => {
            const data = {
                action: Actions.ONBOARD_CUSTOMER,
                access_token: "test_access_token",
                customer_id: "00000000-0000-4000-8000-000000000000",
                first_name: "John",
                last_name: "Doe",
                messageId: "1234"
            };

            const result: ValidationResult = SendgridDataValidator.validateSendOnboardingEmailBody(data);

            expect(setupValidator).toHaveBeenCalledWith(data, expect.anything());
            expect(result.error).toBeUndefined();
        });

        it("should return an error with invalid data", (): void => {
            const data = {
                action: "INVALID_ACTION",
                access_token: "",
                customer_id: "not-a-uuid"
            };

            const result: ValidationResult = SendgridDataValidator.validateSendOnboardingEmailBody(data);

            expect(result.error).toBeDefined();
        });
    });

    describe("validateBaseEmailBody", (): void => {
        it("should validate successfully with valid data", (): void => {
            const data = {
                from: "sender@example.com",
                to: "receiver@example.com",
                subject: "Test Subject",
                data: {
                    action: Actions.SEND_CERTIFICATE
                }
            };

            const result: ValidationResult = SendgridDataValidator.validateBaseEmailBody(data);

            expect(setupValidator).toHaveBeenCalledWith(data, expect.anything(), false);
            expect(result.error).toBeUndefined();
        });

        it("should return an error with invalid data", (): void => {
            const data = {
                from: "invalid-email",
                to: "",
                data: {
                    action: "INVALID_ACTION"
                }
            };

            const result: ValidationResult = SendgridDataValidator.validateBaseEmailBody(data);

            expect(result.error).toBeDefined();
        });
    });

    describe("validateSendCertificateEmailBody", (): void => {
        it("should validate successfully with valid data", (): void => {
            const data = {
                action: Actions.SEND_CERTIFICATE,
                review_id: "00000000-0000-4000-8000-000000000000",
                first_name: "John",
                last_name: "Doe",
                company_name: "Test Company"
            };

            const result: ValidationResult = SendgridDataValidator.validateSendCertificateEmailBody(data);

            expect(setupValidator).toHaveBeenCalledWith(data, expect.anything(), false);
            expect(result.error).toBeUndefined();
        });

        it("should return an error with invalid data", (): void => {
            const data = {
                action: "INVALID_ACTION",
                email: "not-an-email",
                first_name: "",
                last_name: "",
                company_name: ""
            };

            const result: ValidationResult = SendgridDataValidator.validateSendCertificateEmailBody(data);

            expect(result.error).toBeDefined();
        });
    });

    describe("validateSendOrderFilesEmailBody", (): void => {
        it("should validate successfully with valid data", (): void => {
            const data = {
                action: Actions.CREATE_LOCATION,
                email: "john.doe@example.com",
                first_name: "John",
                last_name: "Doe",
                files_path: "asa",
                file_name: "as",
                order_id: "00000000-0000-4000-8000-000000000000"
            };

            const result: ValidationResult = SendgridDataValidator.validateSendOrderFilesEmailBody(data);

            expect(setupValidator).toHaveBeenCalledWith(data, expect.anything());
            expect(result.error).toBeUndefined();
        });

        it("should return an error with invalid data", (): void => {
            const data = {
                action: "INVALID_ACTION",
                email: "not-an-email",
                order_id: "invalid-uuid"
            };

            const result: ValidationResult = SendgridDataValidator.validateSendOrderFilesEmailBody(data);

            expect(result.error).toBeDefined();
        });
    });
});
