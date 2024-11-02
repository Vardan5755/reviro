import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";
import { LoginTypes } from "../../../../common/io/LoginTypes";

/**
 * Class for validating login data using Joi schemas.
 */
export class LoginDataValidator
{
    /**
     * Schema for validating the request body of customer login.
     * @private
     */
    private static basicLoginRequestBodySchema: ObjectSchema = joi.object().keys({
        type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN).required(),
        email: joi.string().email().required(),
        password: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of SSO login.
     * @private
     */
    private static ssoLoginRequestBodySchema: ObjectSchema = joi.object().keys({
        login_type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN).default(LoginTypes.USER_LOGIN)
    });

    /**
     * Validates the request body for login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBasicLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.basicLoginRequestBodySchema);
    }

    /**
     * Validates the request body for SSO login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSSOLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.ssoLoginRequestBodySchema);
    }
}
