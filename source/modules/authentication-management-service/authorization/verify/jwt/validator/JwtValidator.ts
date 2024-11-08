import { LoginTypes } from "@common/io/LoginTypes";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class representing the JWT validator.
 */
export class JwtValidator
{
    /**
     * The schema for the token payload.
     * @private
     */
    private static tokenPayloadSchema: ObjectSchema = joi.object().keys({
        payload: joi.object().keys({
            login_type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN, LoginTypes.REVIEWER_LOGIN).required()
        }).required(),
        aud: joi.string(),
        sub: joi.string().required(),
        iat: joi.number().required(),
        exp: joi.number().required()
    });

    /**
     * Validates the token payload.
     *
     * @param obj - The object to validate.
     * @returns The validation result
     **/
    public static payloadValidate(obj: {}): ValidationResult
    {
        return setupValidator(obj, JwtValidator.tokenPayloadSchema);
    }
}
