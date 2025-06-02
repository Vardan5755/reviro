import { Constants } from "@common/io/Constants";
import { ItemDataValidator } from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { OrderStatus } from "@modules/fulfillment-service/services/order/io/IOrder";
import { PartnerDataValidator } from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating order data using joi schemas.
 */
export class OrderDataValidator
{
    /**
     * Schema for validating the request body of creating an order.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        status: joi.string().default(OrderStatus.ORDER_CREATED),
        items: joi.array().items(ItemDataValidator.createOrderAssignItemRequestBodySchema).min(1).required()
    });

    /**
     * Schema for validating the request body of get order by id.
     */
    private static byIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating an order.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        order_quantity: joi.number().allow(Constants.NULL),
        received_quantity: joi.number().allow(Constants.NULL),
        status: joi.string().allow(Constants.NULL),
        items: joi.array().items(ItemDataValidator.updateOrderAssignItemRequestBodySchema).allow(Constants.NULL),
        partner: PartnerDataValidator.assignPartnerRequestBodySchema.required()
    });

    /**
     * Schema for validating the request body of sending order files.
     */
    private static sendOrderFilesRequestBodySchema: ObjectSchema = joi.object().keys({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the output of an order.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        order_short_id: joi.string().length(3).alphanum().required(),
        status: joi.string().required(),
        files_path: joi.string().required(),
        items: joi.array().items(ItemDataValidator.outputSchema).allow(Constants.NULL),
        partner: PartnerDataValidator.outputSchema.allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of an order attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        order_short_id: joi.string().length(3).alphanum().allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        items: joi.array().items(ItemDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        partner: PartnerDataValidator.outputSchema.allow(Constants.NULL),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk order.
     */
    private static outputItemSchema: ObjectSchema = joi.object({
        data: joi.array().items(OrderDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all order attributes.
     */
    private static outputItemAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(OrderDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating an order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after get order by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.byIdRequestBodySchema);
    }

    /**
     * Validates the output after updating an order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the request body for sending order files.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSendOrderFilesRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.sendOrderFilesRequestBodySchema);
    }

    /**
     * Validates the request body for updating an order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.byIdRequestBodySchema);
    }

    /**
     * Validates the output of an order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.outputItemSchema);
    }

    /**
     * Validates the output of list of order with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, OrderDataValidator.outputItemAttributesSchema);
    }
}
