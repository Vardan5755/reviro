import { Constants } from "@common/io/Constants";
import { SupportedCurrency } from "@common/io/enum/Currency";
import { SupportedLanguage } from "@common/io/enum/Language";
import {
    PartnerDataValidator
} from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating item data using joi schemas.
 */
export class ItemDataValidator
{
    /**
     * Schema for validating the request body of creating an item.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().required(),
        price_per_batch: joi.number().required(),
        currency: joi.string().max(Constants.MAX_STRING_LENGTH).default(SupportedCurrency.EUR),
        language: joi.string().max(Constants.MAX_STRING_LENGTH).default(SupportedLanguage.GERMAN),
        batch_size: joi.number().required(),
        status: joi.string().required(),
        template: joi.string().required(),
        preview: joi.string().required(),
        description: joi.string().allow(null, ""),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        min_order_quantity: joi.number().required(),
        threshold_quantity: joi.number().required(),
        partners: joi.array().items(PartnerDataValidator.assignPartnerRequestBodySchema).required()
    });

    /**
     * Schema for validating the request body of deleting an item by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of assigning an item by id.
     */
    public static assignItemByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema to assign item to order.
     */
    public static assignItemRequestBodySchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        order_quantity: joi.number().required(),
        min_order_quantity: joi.number().required(),
        received_quantity: joi.number().default(0),
        threshold_quantity: joi.number().allow(null, ""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        price_per_batch: joi.number().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        currency: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        language: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        batch_size: joi.number().allow(null),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")
    });

    /**
     * Schema for validating the request body of get item by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get items by ids.
     */
    private static fetchByIdsRequestBodySchema: ObjectSchema = joi.object().keys({
        ids: joi.array().items(joi.string()).min(Constants.MIN_PAGE_SIZE).max(Constants.MAX_PAGE_SIZE).required()
    });

    /**
     * Schema for validating the request body of updating an item.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        price_per_batch: joi.number().allow(Constants.NULL),
        currency: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        language: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        batch_size: joi.number().allow(Constants.NULL),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL),
        min_order_quantity: joi.number().allow(Constants.NULL),
        threshold_quantity: joi.number().allow(Constants.NULL),
        partners: joi.array().items(PartnerDataValidator.assignPartnerRequestBodySchema).allow(Constants.NULL)
    });

    /**
     * Schema for validating the output of an item.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        price_per_batch: joi.number().required(),
        currency: joi.string().required(),
        language: joi.string().required(),
        batch_size: joi.number().required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        min_order_quantity: joi.number().required(),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        threshold_quantity: joi.number().required(),
        order_quantity: joi.number().allow(null),
        current_stock: joi.number().allow(null),
        received_quantity: joi.number().allow(null),
        partners: joi.array().items(PartnerDataValidator.outputSchema).allow(null),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of an item for order.
     */
    public static outputOrderSchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        price_per_batch: joi.number().required(),
        currency: joi.string().required(),
        language: joi.string().required(),
        batch_size: joi.number().required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        min_order_quantity: joi.number().required(),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        threshold_quantity: joi.number().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of an inventory.
     */
    private static outputInventorySchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        price_per_batch: joi.number().required(),
        currency: joi.string().required(),
        language: joi.string().required(),
        batch_size: joi.number().required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        current_stock: joi.number().required(),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        min_order_quantity: joi.number().required(),
        threshold_quantity: joi.number().required(),
        partner: PartnerDataValidator.outputSchema.required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of an item attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        item_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        price_per_batch: joi.number().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        currency: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        language: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        batch_size: joi.number().allow(null),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        template: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        preview: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        description: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        heroboard_url: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        min_order_quantity: joi.number().allow(null, ""),
        threshold_quantity: joi.number().allow(null, ""),
        partners: joi.array().items(PartnerDataValidator.outputAttributesSchema).allow(null),
        created_at: joi.number().allow(null, ""),
        updated_at: joi.number().allow(null, "")
    });

    /**
     * Schema for validating the output of a bulk item.
     */
    private static outputItemSchema: ObjectSchema = joi.object({
        data: joi.array().items(ItemDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all item attributes.
     */
    private static outputItemAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(ItemDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of a bulk inventory.
     */
    private static outputInventoryArraySchema: ObjectSchema = joi.object({
        data: joi.array().items(ItemDataValidator.outputInventorySchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of a plain bulk inventory.
     */
    private static outputPlainInventoryArraySchema: ArraySchema = joi.array().items(ItemDataValidator.outputInventorySchema).required();

    /**
     * Validates the request body for creating an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.createRequestBodySchema);
    }

    /**
     * Validates delete request body for an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates fetch by id request body for an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates fetch by ids request body for an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdsRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.fetchByIdsRequestBodySchema);
    }

    /**
     * Validates the output after updating an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of an item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of item.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputItemSchema);
    }

    /**
     * Validates the output of list of users with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputItemAttributesSchema);
    }

    /**
     * Validates the output of an item single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputAttributesSchema);
    }

    /**
     * Validates the output of an inventory.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputPaginatedInventoryValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputInventoryArraySchema);
    }

    /**
     * Validates the output of an inventory by ids.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputPlainInventoryValidate(data: []): ValidationResult
    {
        return setupValidator(data, ItemDataValidator.outputPlainInventoryArraySchema);
    }
}
