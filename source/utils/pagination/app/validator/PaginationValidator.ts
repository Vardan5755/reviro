import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating pagination data using joi schemas.
 */
export class PaginationValidator
{
    /**
     * The schema for validating pagination input.
     */
    private static paginationInputSchema: ObjectSchema = joi.object({
        page: joi.number().allow(Constants.NULL).default(1),
        limit: joi.number().allow(Constants.NULL).default(10),
        sortBy: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        fromCache: joi.boolean().allow(Constants.NULL).default(false),
        filters: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        sortOrder: joi.string().allow("").valid("ASC", "DESC").default("ASC"),
        search_value: joi.string().max(Constants.MAX_STRING_LENGTH)
    });

    /**
     * The schema for validating pagination output.
     */
    public static paginationOutputSchema: ObjectSchema = joi.object({
        current: joi.number().required(),
        hasNext: joi.boolean().required(),
        hasPrev: joi.boolean().required(),
        next: joi.number().required(),
        prev: joi.number().required(),
        total_pages: joi.number().required(),
        total_items: joi.number().required()
    });

    /**
     * Validates the provided pagination input.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validatePaginationInput(data: {}): ValidationResult
    {
        return setupValidator(data, PaginationValidator.paginationInputSchema);
    }
}
