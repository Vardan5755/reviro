import {
    LoginDataValidator
} from "@modules/authentication-management-service/controllers/validator/LoginDataValidator";
import { LoginTypes } from "@common/io/LoginTypes";
import { ValidationResult } from "joi";

jest.mock("@utils/validator/setupValidator", () => ({
    setupValidator: jest.fn((data, schema) => schema.validate(data))
}));

describe("LoginDataValidator", (): void =>
{
    describe("validateBasicLoginRequestBody", (): void =>
    {
        it("should return validation success for valid basic login request body", (): void =>
        {
            const validData = {
                email: "test@example.com",
                password: "securepassword123"
            };

            const result: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should return validation error for invalid email in basic login request body", (): void =>
        {
            const invalidData = {
                email: "invalid-email",
                password: "securepassword123"
            };

            const result: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"email" must be a valid email/);
        });

        it("should return validation error for missing required fields in basic login request body", (): void =>
        {
            const invalidData = {
                email: "test@example.com"
            };

            const result: ValidationResult = LoginDataValidator.validateBasicLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"password" is required/);
        });
    });

    describe("validateLoginRequestBody", (): void =>
    {
        it("should return validation success for valid login request body", (): void =>
        {
            const validData = {
                login_type: LoginTypes.CUSTOMER_LOGIN
            };

            const result: ValidationResult = LoginDataValidator.validateLoginRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should return validation error for invalid login type in login request body", (): void =>
        {
            const invalidData = {
                login_type: "INVALID_LOGIN_TYPE"
            };

            const result: ValidationResult = LoginDataValidator.validateLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toContain(
                `"login_type" must be one of [${LoginTypes.CUSTOMER_LOGIN}, ${LoginTypes.USER_LOGIN}, ${LoginTypes.REVIEWER_LOGIN}]`
            );
        });

        it("should return validation error for missing required login type in login request body", (): void =>
        {
            const invalidData = {};

            const result: ValidationResult = LoginDataValidator.validateLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"login_type" is required/);
        });
    });
});
