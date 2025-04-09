import { Constants } from "@common/io/Constants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { AlternativesSchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating shipping data using joi schemas.
 */
export class ShippingDataValidator
{
    /**
     * Schema for validating the request body of create shipping.
     */
    public static createShippingRequestBodySchema: ObjectSchema = joi.object({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of create shipping with conditions.
     */
    public static createShippingWithConditionsRequestBodySchema: AlternativesSchema = joi.when("same_as_billing", {
        is: true,
        then: joi.object({
            street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }).default({}),
        otherwise: joi.when("startup_box", {
            is: false,
            then: joi.object({
                street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
            }).default({}),
            otherwise: joi.object({
                street: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                city: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                country: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                postcode: joi.string().max(Constants.MAX_STRING_LENGTH).required()
            }).required()
        })
    });

    /**
     * Schema for validating the request body of shipping when onboarding a customer.
     */
    public static onboardShippingRequestBodySchema: AlternativesSchema = joi.when("same_as_billing", {
        is: true,
        then: joi.object({
            street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }).default({}),
        otherwise: joi.when("startup_box", {
            is: false,
            then: joi.object({
                street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
            }).default({}),
            otherwise: joi.object({
                street: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                city: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                country: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                postcode: joi.string().max(Constants.MAX_STRING_LENGTH).required()
            }).required()
        })
    });

    /**
     * Schema for validating the request body of shipping when self onboarding a customer.
     */
    public static selfOnboardShippingRequestBodySchema: AlternativesSchema = joi.when("same_as_billing", {
        is: true,
        then: joi.object({
            street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }).default({}),
        otherwise: joi.when("startup_box", {
            is: false,
            then: joi.object({
                street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
            }).default({}),
            otherwise: joi.object({
                street: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                city: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                country: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
                postcode: joi.string().max(Constants.MAX_STRING_LENGTH).required()
            }).required()
        })
    });

    /**
     * Schema for validating the request body of delete shipping.
     */
    private static deleteShippingRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of update shipping.
     */
    public static updateShippingRequestBodySchema: ObjectSchema = joi.object().keys({
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of get  shipping by id.
     */
    private static getShippingByLocationIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  shipping by id.
     */
    private static getShippingByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the output of a shipping.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        shipping_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        street: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        postcode: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk Shippings.
     */
    private static outputShippingSchema: ObjectSchema = joi.object({
        data: joi.array().items(ShippingDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for get a shipping by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetByLocationIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.getShippingByLocationIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a shipping by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.getShippingByIdRequestBodySchema);
    }

    /**
     * Validates the request body for get a shipping by Location id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.createShippingRequestBodySchema);
    }

    /**
     * Validates the request body for delete shipping by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.deleteShippingRequestBodySchema);
    }

    /**
     * Validates the request body for update a shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.updateShippingRequestBodySchema);
    }

    /**
     * Validates the request params for create a shipping with conditions.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.getShippingByIdRequestBodySchema);
    }

    /**
     * Validates the output of a shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of shipping.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ShippingDataValidator.outputShippingSchema);
    }
}
