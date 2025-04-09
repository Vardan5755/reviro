import { Constants } from "@common/io/Constants";
import {
    PartnerStatus,
    PartnerType
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {
    RegionDataValidator
} from "@modules/region-service/services/validator/RegionDataValidator";
import {
    UserDataValidator
} from "@modules/user-service/services/user/validator/UserDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating partner data using joi schemas.
 */
export class PartnerDataValidator
{
    /**
     * Schema for validating the request body of creating a partner.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        region_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        status: joi.string().default(PartnerStatus.ACTIVE),
        type: joi.string().default(PartnerType.WAREHOUSE)
    });

    /**
     * Schema for validating the request body of creating a partner.
     */
    public static assignPartnerRequestBodySchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        region: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        type: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of deleting a partner by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get partner by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a partner.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of an partner.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        users: joi.array().items(UserDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        region: RegionDataValidator.outputSchema.allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a partner for order.
     */
    public static outputOrderSchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        users: joi.array().items(UserDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a partner attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        region: RegionDataValidator.outputAttributesSchema.allow(Constants.NULL),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(Constants.NULL, Constants.EMPTY_STRING),
        users: joi.array().items(UserDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk partner.
     */
    private static outputItemSchema: ObjectSchema = joi.object({
        data: joi.array().items(PartnerDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all partner attributes.
     */
    private static outputItemAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(PartnerDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating an partner.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get partner by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating an partner.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a partner.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of partner.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.outputItemSchema);
    }

    /**
     * Validates the output of list of partner with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.outputItemAttributesSchema);
    }

    /**
     * Validates the output of a partner single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PartnerDataValidator.outputAttributesSchema);
    }
}
