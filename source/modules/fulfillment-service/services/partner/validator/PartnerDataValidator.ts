import { Constants } from "@common/io/Constants";
import {
    PartnerStatus,
    PartnerType
} from "@modules/fulfillment-service/services/partner/io/IPartner";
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
        name: joi.string().required(),
        region: joi.object().keys({
            region_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).required(),
            iso: joi.string().allow(null, ""),
            name: joi.string().allow(null, ""),
            currency_code: joi.string().allow(null, ""),
            currency_name: joi.string().allow(null, ""),
            phone: joi.string().allow(null, "")
        }).required(),
        status: joi.string().default(PartnerStatus.ACTIVE),
        type: joi.string().default(PartnerType.WAREHOUSE)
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
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        region: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, "")
    });

    /**
     * Schema for validating the output of an partner.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        region: joi.object().keys({
            region_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).required(),
            iso: joi.string().allow(null, ""),
            name: joi.string().allow(null, ""),
            currency_code: joi.string().allow(null, ""),
            currency_name: joi.string().allow(null, ""),
            phone: joi.string().allow(null, "")
        }).required(),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        users: joi.array().items(UserDataValidator.outputSchema).allow(null, ""),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a partner attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        region: joi.object().keys({
            region_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).allow(null, ""),
            iso: joi.string().allow(null, ""),
            name: joi.string().allow(null, ""),
            currency_code: joi.string().allow(null, ""),
            currency_name: joi.string().allow(null, ""),
            phone: joi.string().allow(null, "")
        }).allow(null, ""),
        status: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        type: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null, ""),
        users: joi.array().items(UserDataValidator.outputSchema).allow(null, ""),
        created_at: joi.number().allow(null, ""),
        updated_at: joi.number().allow(null, "")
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
     * Validates the output of an partner.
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
