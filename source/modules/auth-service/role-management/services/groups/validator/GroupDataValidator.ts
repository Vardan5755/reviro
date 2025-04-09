import { Constants } from "@common/io/Constants";
import {
    RoleDataValidator
} from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating group data using Joi schemas.
 */
export class GroupDataValidator
{
    /**
     * Schema for validating the request body of creating a group.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING).default(true),
        roles: joi.array().items(RoleDataValidator.assignRoleRequestBodySchema).min(1).required()
    });

    /**
     * Schema for validating the request body of assigning a group.
     */
    public static assignGroupRequestBodySchema: ObjectSchema = joi.object().keys({
        group_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of deleting a group by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get group by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a group.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        roles: joi.array().items(RoleDataValidator.assignRoleRequestBodySchema).allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a group.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        group_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        roles: joi.array().items(RoleDataValidator.outputSchema).min(1).required(),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a group attributes.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        group_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        roles: joi.array().items(RoleDataValidator.outputSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk group.
     */
    private static outputGroupSchema: ObjectSchema = joi.object({
        data: joi.array().items(GroupDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all group attributes.
     */
    private static outputGroupAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(GroupDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a group.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get a group by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating a group.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a group.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of the group.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.outputGroupSchema);
    }

    /**
     * Validates the output of the list of groups with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.outputGroupAttributesSchema);
    }

    /**
     * Validates the output of a group single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, GroupDataValidator.outputAttributesSchema);
    }
}
