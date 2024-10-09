import { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Validates an object against a given Joi schema.
 *
 * @param obj - The object to validate.
 * @param schema - The Joi schema to validate against.
 * @returns The result of the validation.
 */
export function setupValidator(obj: {}, schema: ObjectSchema | ArraySchema): ValidationResult
{
    return schema.validate(obj, { stripUnknown: true });
}
