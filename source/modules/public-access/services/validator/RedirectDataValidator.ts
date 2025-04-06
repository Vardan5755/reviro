import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating redirect data.
 */
export class RedirectDataValidator
{
    /**
     * Schema for validating the redirect QR code request body.
     */
    private static redirectQrRequestBodySchema: ObjectSchema = joi.object().keys({
        item_slug: joi.string().required(),
        batch_number: joi.string().required()
    });

    /**
     * Validates the redirect QR code attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static redirectQrAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RedirectDataValidator.redirectQrRequestBodySchema);
    }
}
