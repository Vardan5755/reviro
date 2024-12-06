import {
    JwtValidator
} from "@modules/authentication-management-service/authorization/verify/jwt/validator/JwtValidator";
import { LoginTypes } from "@common/io/LoginTypes";
import { ValidationResult } from "joi";

jest.mock("@utils/validator/setupValidator", () => ({
    setupValidator: jest.fn()
}));

describe("JwtValidator", (): void =>
{
    const { setupValidator } = require("@utils/validator/setupValidator");

    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should return an error for missing required fields", (): void =>
    {
        const invalidPayload = {
            login_type: LoginTypes.CUSTOMER_LOGIN,
            sub: "sub_value",
            iat: 1617181723
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{ message: "\"exp\" is required" }]
            },
            value: null
        });

        const result: ValidationResult = JwtValidator.payloadValidate(invalidPayload);

        expect(result.error).toBeTruthy();
        expect(result.error.details[0].message).toBe("\"exp\" is required");
        expect(setupValidator).toHaveBeenCalledWith(invalidPayload, JwtValidator["tokenPayloadSchema"]);
    });

    it("should validate a valid payload successfully", (): void =>
    {
        const validPayload = {
            login_type: LoginTypes.CUSTOMER_LOGIN,
            aud: "aud_value",
            sub: "sub_value",
            iat: 1617181723,
            exp: 1617185323
        };

        setupValidator.mockReturnValue({ error: null, value: validPayload });

        const result: ValidationResult = JwtValidator.payloadValidate(validPayload);

        expect(result.error).toBeNull();
        expect(result.value).toBe(validPayload);
        expect(setupValidator).toHaveBeenCalledWith(validPayload, JwtValidator["tokenPayloadSchema"]);
    });

    it("should return an error for invalid login_type", (): void =>
    {
        const invalidLoginTypePayload = {
            login_type: "INVALID_LOGIN_TYPE",
            aud: "aud_value",
            sub: "sub_value",
            iat: 1617181723,
            exp: 1617185323
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{ message: "\"login_type\" must be one of [CUSTOMER_LOGIN, USER_LOGIN, REVIEWER_LOGIN]" }]
            },
            value: null
        });

        const result: ValidationResult = JwtValidator.payloadValidate(invalidLoginTypePayload);

        expect(result.error).toBeTruthy();
        expect(result.error.details[0].message).toBe("\"login_type\" must be one of [CUSTOMER_LOGIN, USER_LOGIN, REVIEWER_LOGIN]");
        expect(setupValidator).toHaveBeenCalledWith(invalidLoginTypePayload, JwtValidator["tokenPayloadSchema"]);
    });

    it("should return an error for missing sub field", (): void =>
    {
        const missingSubPayload = {
            login_type: LoginTypes.CUSTOMER_LOGIN,
            aud: "aud_value",
            iat: 1617181723,
            exp: 1617185323
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{ message: "\"sub\" is required" }]
            },
            value: null
        });

        const result: ValidationResult = JwtValidator.payloadValidate(missingSubPayload);

        expect(result.error).toBeTruthy();
        expect(result.error.details[0].message).toBe("\"sub\" is required");
        expect(setupValidator).toHaveBeenCalledWith(missingSubPayload, JwtValidator["tokenPayloadSchema"]);
    });

    it("should return an error for invalid iat type", (): void =>
    {
        const invalidIatPayload = {
            login_type: LoginTypes.CUSTOMER_LOGIN,
            aud: "aud_value",
            sub: "sub_value",
            iat: "invalid_iat",
            exp: 1617185323
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{ message: "\"iat\" must be a number" }]
            },
            value: null
        });

        const result: ValidationResult = JwtValidator.payloadValidate(invalidIatPayload);

        expect(result.error).toBeTruthy();
        expect(result.error.details[0].message).toBe("\"iat\" must be a number");
        expect(setupValidator).toHaveBeenCalledWith(invalidIatPayload, JwtValidator["tokenPayloadSchema"]);
    });

    it("should return an error for invalid exp type", (): void =>
    {
        const invalidExpPayload = {
            login_type: LoginTypes.CUSTOMER_LOGIN,
            aud: "aud_value",
            sub: "sub_value",
            iat: 1617181723,
            exp: "invalid_exp"
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{ message: "\"exp\" must be a number" }]
            },
            value: null
        });

        const result: ValidationResult = JwtValidator.payloadValidate(invalidExpPayload);

        expect(result.error).toBeTruthy();
        expect(result.error.details[0].message).toBe("\"exp\" must be a number");
        expect(setupValidator).toHaveBeenCalledWith(invalidExpPayload, JwtValidator["tokenPayloadSchema"]);
    });
});
