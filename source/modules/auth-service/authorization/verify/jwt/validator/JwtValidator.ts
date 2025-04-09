import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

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
        login_type: joi.string().valid(LoginTypes.CUSTOMER_LOGIN, LoginTypes.USER_LOGIN, LoginTypes.REVIEWER_LOGIN).required(),
        password: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        aud: joi.string(),
        sub: joi.string().required(),
        iat: joi.number().required(),
        exp: joi.number().required()
    });

    /**
     * Schema for validating the output of a customer.
     */
    public static outputRolesSchema: ArraySchema = joi.array().items(
        joi.object({
            role_id: joi.string(),
            name: joi.string(),
            permissions: joi.array().items(
                joi.object({
                    permission_id: joi.string(),
                    name: joi.string(),
                    tag: joi.string()
                })
            )
        })
    );

    /**
     * Schema for validating the output of a group.
     */
    public static outputGroupsSchema: ArraySchema = joi.array().items(
        joi.object({
            group_id: joi.string(),
            name: joi.string(),
            roles: joi.array().items(
                joi.object({
                    role_id: joi.string(),
                    name: joi.string(),
                    permissions: joi.array().items(
                        joi.object({
                            permission_id: joi.string(),
                            name: joi.string(),
                            tag: joi.string()
                        })
                    )
                })
            )
        }));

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
