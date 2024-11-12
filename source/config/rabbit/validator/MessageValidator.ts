import joi, { ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../utils/validator/setupValidator";

/**
 * Class responsible for validating message payloads.
 */
export class MessageValidator
{
    /**
     * Schema for validating the request body of an update transport message.
     *
     * Fields:
     * - transport_id: string, required
     * - route_id: string, required
     * - lat: number, required
     * - lon: number, required
     * - timestamp: number, required
     */
    private static updateTransportRequestBodySchema: ObjectSchema = joi.object().keys({
        transport_id: joi.string().required(),
        route_id: joi.string().required(),
        lat: joi.number().required(),
        lon: joi.number().required(),
        timestamp: joi.number().required()
    });

    /**
     * Validates the request body of an update transport message against the schema.
     *
     * @param data - The data to validate.
     * @returns The result of the validation.
     */
    public static validateUpdateTransportRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, MessageValidator.updateTransportRequestBodySchema);
    }
}
