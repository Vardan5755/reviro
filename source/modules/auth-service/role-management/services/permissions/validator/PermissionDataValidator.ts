import { Constants } from "@common/io/Constants";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating permission data using Joi schemas.
 */
export class PermissionDataValidator
{
    /**
     * Schema for validating the request body of creating a permission.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING).default(true),
        tag: joi.string().required()
    });

    /**
     * Schema for validating the request body of assigning a permission to the role.
     */
    public static assignPermissionRequestBodySchema: ObjectSchema = joi.object().keys({
        permission_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        tag: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the request body of deleting a permission by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get permission by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of updating a permission.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        tag: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a permission.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        permission_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        name: joi.string().required(),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().required(),
        tag: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a permission attributes.
     */
    public static outputAttributesSchema: ObjectSchema = joi.object().keys({
        permission_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        description: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        label: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        is_editable: joi.boolean().allow(Constants.NULL, Constants.EMPTY_STRING),
        tag: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
    });

    /**
     * Schema for validating the output of a bulk permission.
     */
    private static outputPermissionSchema: ObjectSchema = joi.object({
        data: joi.array().items(PermissionDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all permission attributes.
     */
    private static outputPermissionAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(PermissionDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a permission.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the output after delete by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the output after get a permission by id .
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output after updating a permission.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.updateRequestBodySchema);
    }

    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output of a permission.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of the permission.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.outputPermissionSchema);
    }

    /**
     * Validates the output of the list of permissions with specified attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.outputPermissionAttributesSchema);
    }

    /**
     * Validates the output of a permission single attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputSingleAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, PermissionDataValidator.outputAttributesSchema);
    }
}
