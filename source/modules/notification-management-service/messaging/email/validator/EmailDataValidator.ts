import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating email data using Joi schemas.
 */
export class EmailDataValidator
{
    /**
     * Schema for validating the request body of sending an email.
     *
     * @private
     */
    private static sendEmailBodySchema: ObjectSchema = joi.object().keys({
        from: joi.string().email().required(),
        to: joi.string().email().required(),
        subject: joi.string().required(),
        data: joi.object().required()
    });

    /**
     * Validates the request body for sending an email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSendEmailBody(data: {}): ValidationResult
    {
        return setupValidator(data, EmailDataValidator.sendEmailBodySchema);
    }
}
