import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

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
        email: joi.string().email().required(),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of local login.
     * @private
     */
    private static localLoginRequestBodySchema: ObjectSchema = joi.object().keys({
        login_type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN, LoginTypes.REVIEWER_LOGIN).required(),
        email: joi.string().email().required(),
        password: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        access_token: joi.string().allow(Constants.NULL),
        heroboard_id: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * Schema for validating the request body of SSO login.
     * @private
     */
    private static oauthLoginRequestBodySchema: ObjectSchema = joi.object().keys({
        login_type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN, LoginTypes.REVIEWER_LOGIN).required(),
        access_token: joi.string().allow(Constants.NULL),
        heroboard_id: joi.string().max(Constants.MAX_STRING_LENGTH)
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
    public static validateOAuthLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.oauthLoginRequestBodySchema);
    }

    /**
     * Validates the request body for local login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateLocalLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.localLoginRequestBodySchema);
    }

    /**
     * Validates the request body for after login.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateAfterLoginRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LoginDataValidator.oauthLoginRequestBodySchema);
    }
}
