import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating authentication data using Joi schemas.
 */
export class AuthDataValidator
{
    /**
     * Schema for validating the request body of creating a authentication.
     */
    private static createAuthRequestBodySchema: ObjectSchema = joi.object().keys({});

    /**
     * Schema for validating the output of a authentication.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({});

    /**
     * Validates the request body for creating a authentication.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateAuthRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, AuthDataValidator.createAuthRequestBodySchema);
    }

    /**
     * Validates the output of a authentication.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, AuthDataValidator.outputSchema);
    }
}
