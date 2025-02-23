import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating image data using joi schemas.
 */
export class ImageDataValidator
{
    /**
     * Schema for validating the output of uploading an image.
     * @private
     */
    private static outputSchema: ObjectSchema = joi.object({
        image: joi.string().required()
    });

    /**
     * Schema for validating the output of uploading an image.
     *
     * @private
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ImageDataValidator.outputSchema);
    }
}
