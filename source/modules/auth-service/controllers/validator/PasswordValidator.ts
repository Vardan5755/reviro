import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, StringSchema, ValidationResult } from "joi";

/**
 * Class for validating password-related data using Joi schemas.
 */
export class PasswordValidator
{
    public static strongPasswordValidationSchema: StringSchema = joi.string()
        .min(8)
        .max(Constants.MAX_STRING_LENGTH)
        .pattern(/[A-Z]/, { name: "uppercase letter" })
        .pattern(/[a-z]/, { name: "lowercase letter" })
        .pattern(/[0-9]/, { name: "digit" })
        .pattern(/[!@#$%^&*(),.?":{}|<>]/, { name: "special character" })
        .pattern(/^\S*$/)
        .required()
        .messages({
            "string.pattern.name": "Password must contain at least one {#name}.",
            "string.pattern.base": "Password must not contain spaces.",
            "string.min": "Password must be at least {#limit} characters long.",
            "any.required": "Password is required."
        });

    /**
     * Schema for validating the request body of create password.
     * @private
     */
    private static createPasswordRequestBodySchema: ObjectSchema = joi.object().keys({
        password: PasswordValidator.strongPasswordValidationSchema
    });

    /**
     * Schema for validating the request body of create password.
     * @private
     */
    private static forgotPasswordRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Validates the request body for creating a password.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreatePasswordRequestBody(data: any): ValidationResult
    {
        return setupValidator(data, PasswordValidator.createPasswordRequestBodySchema);
    }

    /**
     * Validates the request body for forgot ] password.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateForgotPasswordRequestBody(data: any): ValidationResult
    {
        return setupValidator(data, PasswordValidator.forgotPasswordRequestBodySchema);
    }
}
