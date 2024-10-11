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
    private static customerLoginRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().required(),
        password: joi.string().required()
    });

    /**
     * Validates the request body for customer login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCustomerLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.customerLoginRequestBodySchema);
    }
}
