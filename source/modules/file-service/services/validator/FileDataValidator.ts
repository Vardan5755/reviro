import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating image data using joi schemas.
 */
export class FileDataValidator
{
    /**
     * Schema for validating the output of uploading an image.
     * @private
     */
    private static outputSchema: ObjectSchema = joi.object().pattern(
        joi.string(),
        joi.string().required()
    ).required();

    /**
     * Schema for validating the output of uploading an image.
     *
     * @private
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, FileDataValidator.outputSchema);
    }
}
