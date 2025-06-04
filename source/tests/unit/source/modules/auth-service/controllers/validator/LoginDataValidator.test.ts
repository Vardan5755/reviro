import {LoginTypes} from "@common/io/enum/LoginTypes";
import {LoginDataValidator} from "@modules/auth-service/controllers/validator/LoginDataValidator";
import {ValidationResult} from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: jest.fn((data: any, schema: any): any => schema.validate(data))
}));

describe("LoginDataValidator", (): void => {
    let result: ValidationResult;

    describe("validateBasicLoginRequestBody", (): void => {
        it("should return validation success for valid basic login request body", (): void => {
            const validData = {
                email: "test@example.com",
                password: "securepassword123"
            };

            result = LoginDataValidator.validateBasicLoginRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should return validation error for invalid email in basic login request body", (): void => {
            const invalidData = {
                email: "invalid-email",
                password: "securepassword123"
            };

            result = LoginDataValidator.validateBasicLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"email" must be a valid email/);
        });

        it("should return validation error for missing required fields in basic login request body", (): void => {
            const invalidData = {
                email: "test@example.com"
            };

            result = LoginDataValidator.validateBasicLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"password" is required/);
        });
    });

    describe("validateOAuthLoginRequestBody", (): void => {
        it("should return validation success for valid OAuth login request body", (): void => {
            const validData = {
                login_type: LoginTypes.USER_LOGIN,
            };

            result = LoginDataValidator.validateOAuthLoginRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should return validation error for invalid login_type in OAuth login request body", (): void => {
            const invalidData = {
                login_type: "INVALID_LOGIN_TYPE",
                oauth_token: "valid_oauth_token"
            };

            result = LoginDataValidator.validateOAuthLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toContain(
                `"login_type" must be one of [${LoginTypes.CUSTOMER_LOGIN}, ${LoginTypes.USER_LOGIN}, ${LoginTypes.REVIEWER_LOGIN}]`
            );
        });

        it("should return validation error for missing login_type in OAuth login request body", (): void => {
            const invalidData = {
                oauth_token: "valid_oauth_token"
            };

            result = LoginDataValidator.validateOAuthLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"login_type" is required/);
        });
    });

    describe("validateLocalLoginRequestBody", (): void => {
        it("should return validation success for valid login request body", (): void => {
            const validData = {
                login_type: LoginTypes.CUSTOMER_LOGIN,
                email: "test@gmail.com",
                password: "Pass123!"
            };

            result = LoginDataValidator.validateLocalLoginRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should return validation error for invalid login type in login request body", (): void => {
            const invalidData = {
                login_type: "INVALID_LOGIN_TYPE"
            };

            result = LoginDataValidator.validateLocalLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toContain(
                `"login_type" must be one of [${LoginTypes.CUSTOMER_LOGIN}, ${LoginTypes.USER_LOGIN}, ${LoginTypes.REVIEWER_LOGIN}]`
            );
        });

        it("should return validation error for missing required login type in login request body", (): void => {
            const invalidData = {};

            result = LoginDataValidator.validateLocalLoginRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"login_type" is required/);
        });
    });
});
