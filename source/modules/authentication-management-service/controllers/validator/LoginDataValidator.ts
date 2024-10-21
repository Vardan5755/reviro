import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating login data using Joi schemas.
 */
export class LoginDataValidator
{
    /**
     * Schema for validating the request body of customer login.
     */
    private static loginRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required(),
        password: joi.string().max(255).required()
    });

    /**
     * Validates the request body for login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.loginRequestBodySchema);
    }
}
