import { Constants } from "@common/io/Constants";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { LocationDataValidator } from "@modules/location-service/services/location/validator/LocationDataValidator";
import { CompanyDataValidator } from "@modules/company-service/services/company/validator/CompanyDataValidator";

/**
 * Class for validating CustomerOrder data using joi schemas.
 */
export class CustomerOrderDataValidator
{
    /**
     * Schema for validating the request body of creating an customer-order.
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
        status: joi.string().required(),
        amount: joi.number().required(),
        priority: joi.string().required()
    });

    /**
     * Schema for validating the request body of deleting an customer-order by id.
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
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating an customer-order.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        amount: joi.number().allow(null, ""),
        priority: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")
    });

    /**
     * Schema for validating the output of an customer-order.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        customer_order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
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
        customer: CustomerDataValidator.outputSchema.required(),
        company: CompanyDataValidator.outputSchema.required(),
        location: LocationDataValidator.outputSchema.required(),
        status: joi.string().required(),
        amount: joi.number().required(),
        priority: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of an customer-order attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        customer_order_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        amount: joi.number().allow(null, ""),
        priority: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        created_at: joi.number().allow(null, ""),
        updated_at: joi.number().allow(null, "")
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
     * Validates the request body for creating an customer-order.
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
        return setupValidator(data, CustomerOrderDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating an customer-order.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of an customer-order.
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
     * Validates the output of list of users with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputCustomerOrderAttributesSchema);
    }

    /**
     * Validates the output of an customer-order single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CustomerOrderDataValidator.outputAttributesSchema);
    }
}
