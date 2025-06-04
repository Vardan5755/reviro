import { Constants } from "@common/io/Constants";
import {
    PermissionDataValidator
} from "@modules/auth-service/role-management/services/permissions/validator/PermissionDataValidator";
import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating role data using Joi schemas.
 */
export class RoleDataValidator
{
    /**
     * Schema for validating the request body of creating a role.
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
        permissions: joi.array().items(PermissionDataValidator.assignPermissionRequestBodySchema).min(1).required()
    });

    /**
     * Schema for validating the request body of assigning a role.
     */
    public static assignRoleRequestBodySchema: ObjectSchema = joi.object().keys({
        role_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of deleting a role by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get role by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a role.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        permissions: joi.array().items().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a role.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        role_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        partner_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().required(),
        permissions: joi.array().items(PermissionDataValidator.outputSchema).min(1).allow(Constants.NULL),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a role attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        role_id: joi.string().uuid({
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
        permissions: joi.array().items(PermissionDataValidator.outputAttributesSchema).allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk role.
     */
    private static outputRoleSchema: ObjectSchema = joi.object({
        data: joi.array().items(RoleDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all role attributes.
     */
    private static outputRoleAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(RoleDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a role.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get a role by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating a role.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a role.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of the role.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.outputRoleSchema);
    }

    /**
     * Validates the output of the list of roles with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.outputRoleAttributesSchema);
    }

    /**
     * Validates the output of a role single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, RoleDataValidator.outputAttributesSchema);
    }
}
