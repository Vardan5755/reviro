import { Constants } from "@common/io/Constants";
import { CompanyDataValidator } from "@modules/company-service/services/company/validator/CompanyDataValidator";
import { CustomerOrderStatus } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { ItemDataValidator } from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { PartnerDataValidator } from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating CustomerOrder data using joi schemas.
 */
export class CustomerOrderDataValidator
{
    /**
     * Schema for validating the request body of creating a customer-order.
     */

    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        status: joi.string().default(CustomerOrderStatus.NEW),
        items: joi.array().items(ItemDataValidator.assignItemByIdRequestBodySchema).min(1).required(),
        priority: joi.string().required()
    });

    /**
     * Schema for validating the request body of deleting a customer-order by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get customer-order by id.
     */
    private static byIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a customer-order.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        order_quantity: joi.number().allow(Constants.NULL),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        items: joi.array().items(ItemDataValidator.assignItemByIdRequestBodySchema).allow(Constants.NULL),
        priority: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of bulk updating a customer-order statuses.
     */
    private static bulkUpdateStatusesRequestBodySchema: ObjectSchema = joi.object().keys({
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        ids: joi.array().items(joi.string()).min(1).required()
    });

    /**
     * Schema for validating the request body of assigning batches to customer-orders.
     */
    private static assignBatchesRequestBodySchema: ObjectSchema = joi.object().keys({
        redirect_url: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        tracking_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        assignments: joi.array().items(joi.object().keys({
            item_id: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
            batch_quantity: joi.number().required(),
            order_quantity: joi.number().required(),
            batch_urls: joi.array().items(joi.string()).min(1).required()
        })).min(1).required()
    });

    /**
     * Schema for validating the output of a customer-order.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        customer_order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_order_short_id: joi.string().length(3).alphanum().required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        amount: joi.number().required(),
        customer: CustomerDataValidator.outputSchema.allow(Constants.NULL),
        company: CompanyDataValidator.outputSchema.allow(Constants.NULL),
        location: LocationDataValidator.outputSchema.allow(Constants.NULL),
        partner: PartnerDataValidator.outputOrderSchema.allow(Constants.NULL),
        items: joi.array().items(ItemDataValidator.outputSchema).min(1).required(),
        tracking_id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        image: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        priority: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a customer-order attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        customer_order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_order_short_id: joi.string().length(3).alphanum().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        amount: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        items: joi.array().items(ItemDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        tracking_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        image: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        priority: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk customer-order.
     */
    private static outputCustomerOrderSchema: ObjectSchema = joi.object({
        data: joi.array().items(CustomerOrderDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all customer-order attributes.
     */
    private static outputCustomerOrderAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(CustomerOrderDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a customer-order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get customer-order by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.byIdRequestBodySchema);
    }

    /**
     * Validates updating a customer-order request body.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the request parameters for updating a customer-order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.byIdRequestBodySchema);
    }

    /**
     * Validates the request body for bulk updating customer-order statuses.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBulkUpdateStatusRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.bulkUpdateStatusesRequestBodySchema);
    }

    /**
     * Validates the request body for assigning batches to customer-orders.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateAssignBatchesRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.assignBatchesRequestBodySchema);
    }

    /**
     * Validates the request parameters for assigning batches to customer-orders.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateAssignBatchesRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.byIdRequestBodySchema);
    }

    /**
     * Validates the output of a customer-order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of customer-order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputCustomerOrderSchema);
    }

    /**
     * Validates the output of list of customer orders with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputCustomerOrderAttributesSchema);
    }

    /**
     * Validates the output of a customer-order single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputAttributesSchema);
    }
}
