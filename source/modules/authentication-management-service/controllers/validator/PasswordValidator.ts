import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating password-related data using Joi schemas.
 */
export class PasswordValidator
{
    /**
     * Schema for validating the request body of create password.
     * @private
     */
    private static createPasswordRequestBodySchema: ObjectSchema = joi.object().keys({
        password: joi.string().max(Constants.MAX_STRING_LENGTH).required()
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
}
